import { setUser, readConfig, type Config } from "./config.js";
import { createUser, getUser, deleteUsers, getUsers, type User, getUserById } from "./lib/db/queries/users.js";
import { fetchFeed } from "./fetchfeed.js";
import { createFeed, getFeedByURL, deleteFeeds, getFeeds, type Feed, getNextFeedToFetch, markFeedFetched } from "./lib/db/queries/feeds.js";
import { type BasicFeedFollow, type CompleteFeedFollow, createFeedFollow, getFeedFollowsForUser, deleteFeedFollows, removeFeedFollow } from "./lib/db/queries/feedfollows.js";
import { createPost, getPostsForUser, getPostURLs, type Post, type Postable } from "./lib/db/queries/posts.js";

type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
type CommandsRegistry = Map<string, CommandHandler>;
type UserCommandHandler = (cmdName: string, user: User, ...args: string[]) => Promise<void>;


async function handlerLogin(cmdName: string, ...args: string[]) {
  if (args.length == 0){
    throw Error("The login handler expects a single argument (the username)");
  }
  const userData = await getUser(args[0]);
  //console.log(userData);
  if (!userData){
    throw Error("User does not exist.");
  }
  setUser(args[0]);
  console.log("User set");
}

async function handlerRegister(cmdName: string, ...args: string[]){
  if (args.length == 0){
    throw Error("The register handler expects a single argument (the username)");
  }
  //console.log("In the function");
  //console.log("Wellll");
  await createUser(args[0]);
  //console.log("In the function");
  setUser(args[0]);
  console.log("User was successfully created.");
  console.log(await getUser(args[0]));
}

async function handlerReset(cmdName: string, ...args: string[]){
  await deleteUsers();
  await deleteFeeds();
  await deleteFeedFollows();
  console.log("Database reset, no current users or feeds.");
}

async function handlerUsers(cmdName: string, ...args: string[]){
  const u = await getUsers();
  if (!u) return;
  let outStr: string = "";
  const cfg = readConfig();
  for (const v of u){
    outStr += `\n* ${v.name}`;
    if (cfg.currentUserName === v.name){
      outStr += " (current)";
    }
  }
  console.log(outStr.slice(1));
}

async function handlerAgg(cmdName: string, ...args: string[]){
  if (args.length === 0){
    throw Error("Time argument missing");
  }
  const duration: number = parseDuration(args[0]);
  scrapeFeeds().catch(handleError);
  const intervalId = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, duration);
  console.log(`Collecting feeds every ${args[0]}`);
  const feed = await fetchFeed("https://www.wagslane.dev/index.xml");
  //console.log(feed);
  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(intervalId);
      resolve();
    });
  });
}

async function handlerAddfeed(cmdName: string, user: User, ...args:string[]){
  //console.log(args);
  if (args.length < 2){
    throw Error("addfeed takes two arguments; feed name and URL.");
  }
  const name: string = args[0];
  const url: string = args[1];
  const feed = await createFeed(name, url, user.id);
  if (!feed || feed.length === 0){
    throw Error("Failed to fetch new feed.");
  }
  const f = middlewareLoggedIn(handlerFollow);
  await f(cmdName, feed[0].url);
  printFeed(feed[0], user);
}

async function handlerFeeds(cmdName: string, ...args: string[]){
  const f: Feed[] = await getFeeds();
  if (!f) return;
  const cache = new Map<string, string>();
  let outStr: string = "";
  for (const v of f){
    if (!cache.has(v.userId)){
      const u = await getUserById(v.userId);
      if (u.length === 0){
        throw Error("User not found");
      }
      cache.set(v.userId, u[0].name);
    }
    outStr += `\n* ${v.name} by ${cache.get(v.userId)}: ${v.url}`;
  }
  console.log(outStr.slice(1));
}

async function handlerFollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length === 0){
    throw Error("URL argument missing.");
  }
  const f: Feed[] = await getFeedByURL(args[0])
  if (!f) return;
  if (f.length === 0){
    throw Error("Feed not registered for this URL.");
  }
  const newFeedFollow: CompleteFeedFollow[] = await createFeedFollow(user, f[0]);
  //console.log(await getFeedFollows());
  console.log(`User "${newFeedFollow[0].userName}" followed feed "${newFeedFollow[0].feedName}"`);
}

async function handlerFollowing(cmdName: string, user: User, ...args: string[]) {
  const follows: BasicFeedFollow[] = await getFeedFollowsForUser(user);
  //console.log(follows);
  //console.log(await getFeedFollows());
  let outStr: string = `${user.name} follows these feeds;`;
  for (const follow of follows){
    outStr += `\n * ${follow.feedName}`;
  }
  console.log(outStr);
}

async function handlerUnfollow(cmdName: string, user: User, ...args: string[]){
  if (args.length === 0){
    throw Error("URL argument missing.");
  }
  const f = await getFeedByURL(args[0])
  if (f.length === 0){
    throw Error("Feed not registered for this URL.")
  }
  await removeFeedFollow(user.id, f[0].id);
}

async function handlerBrowse(cmdName: string, user: User, ...args: string[]) {
  let limit: number = 2;
  if (args.length){
    if (!Number.isNaN(+args[0])){
      limit = +args[0];
    }
  }
  const posts_: Post[] = await getPostsForUser(user, limit);
  let outStr: string = `Fetched posts from feeds followed by ${user.name}`;
  for (const post of posts_){
    outStr += `\n- ${post.title} published at ${post.publishedAt}`;
    outStr += `\n  - ${post.description}`;
  }
  console.log(outStr);
}

function printFeed(feed: Feed, user: User){
  console.log(feed);
  console.log(user);
}

async function getCurrentUser(): Promise<User> {
  const cfg = readConfig();
  const u: User[] = await getUser(cfg.currentUserName);
  if (u.length === 0){
    throw Error("Could not fetch current user.")
  }
  if (u.length > 1){
    throw Error("Could not identify unique current user.")
  }
  return u[0];
}

function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);
  if (!match){
    throw Error("Invalid time input");
  }
  const num: number = +match[1];
  if (Number.isNaN(num)){
    throw Error("Invalid time input");
  }
  switch(match[2]){
    case 'ms':
      return num;
    case 's':
      return num*1000;
    case 'm':
      return num*60000;
    case 'h':
      return num*3600000;
    default:
      throw Error("Invalid time input");
  }
}

async function scrapeFeeds(){
  const now_: Date = new Date();
  const maxIter: number = 50;
  let i = 0;
  const toFetch: Feed | undefined = await getNextFeedToFetch();
  if (!toFetch){
     throw Error("Found nothing to fetch.");
  }
  console.log(now_);
  console.log(toFetch.lastFetchedAt);
  //if (toFetch.lastFetchedAt !== null && i >= numFeeds){
  //  if (toFetch.lastFetchedAt > now_){
  //    break;
  //  }
  //}
  await markFeedFetched(toFetch.id);
  console.log("BYE!");
  const data = await fetchFeed(toFetch.url);
  console.log("HEY!");
  const oldPostURLs: string[] = await getPostURLs();
  for (const item of data.items){
    console.log(typeof item.pubDate);
    if (!item.pubDate){
      item.pubDate = Date.now();
    }
    if (typeof(item.pubDate) === 'string'){
      item.pubDate = new Date(item.pubDate);
    }
    console.log(item.pubDate);
    console.log(new Date(item.pubDate));
    console.log("WHY");
    if (!oldPostURLs.includes(item.link)){
      await createPost({
        title: item.title,
        url: item.link,
        description: item.description,
        publishedAt: item.pubDate,
        feedId: toFetch.id
      })
    }
    console.log("BYE!");
  }
  //let outStr: string = `Items fetched from "${toFetch.name}" at "${toFetch.url}":`;
  //for (const item of data.items){
  //  outStr += `\n* ${item.title}`;
  //}
  //console.log(outStr);
  i++;
}

function registerCommand(registry: CommandsRegistry, cmdName: string, handler: CommandHandler){
  registry.set(cmdName, handler);
}

function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler{
  return async (cmdName: string, ...args: string[]) => {
    const user: User = await getCurrentUser();
    return handler(cmdName, user, ...args);
  };
}

async function runCommand(registry: CommandsRegistry, cmdName: string, ...args: string[]){
  if (!registry.has(cmdName)){
    throw Error("Undefined command");
  }
  const f = registry.get(cmdName);
  if(f) await f(cmdName, ...args);
  else throw Error("What?");
}

function handleError(error:Error){
  console.log(error);
}

async function main() {
  //setUser("Alf");
  const cfg: Config = readConfig();
  //console.log(cfg);

  const cm: CommandsRegistry = new Map<string, CommandHandler>();
  registerCommand(cm, "login", handlerLogin);
  registerCommand(cm, "register", handlerRegister);
  registerCommand(cm, "reset", handlerReset);
  registerCommand(cm, "users", handlerUsers);
  registerCommand(cm, "agg", handlerAgg);
  registerCommand(cm, "addfeed", middlewareLoggedIn(handlerAddfeed));
  registerCommand(cm, "feeds", handlerFeeds);
  registerCommand(cm, "follow", middlewareLoggedIn(handlerFollow));
  registerCommand(cm, "following", middlewareLoggedIn(handlerFollowing));
  registerCommand(cm, "unfollow", middlewareLoggedIn(handlerUnfollow));
  registerCommand(cm, "browse", middlewareLoggedIn(handlerBrowse));

  const argv: string[] = process.argv.slice(2);
  if (argv.length == 0){
    throw Error("Not enough arguments");
  }
  //console.log(argv);
  //console.log(await getUser("Laneee"))
  await runCommand(cm, argv[0], ...argv.slice(1));
  process.exit(0);
}

main();

