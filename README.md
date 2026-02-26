This program requires heavy use of commands.
Please do not use it.

It requires Drizzle-ORM related files and NPM related files.
Also there needs to be a .gatorconfig.json file in the user's home directory with a URL pointing to the online database.
May need to run "npm run db:generate" and "npm run db:migrate" if required database-related files are not present.

All commands are of the following form;
npm run start <cmdName> <...args>

These are the available commands;
addfeed <feedName> <feedURL>: adds a feed to the database.
agg <timer>: collects posts from the feeds. Repeats on a timer, keeps running until user stops the program. Input is on the form "1m", "2s", etc.
browse <postLimit>: prints recent posts from a feed, up to a limit.
feeds: prints all feeds, including user responsible and URL.
follow <feedURL>: makes current user follow a feed. This feed must already be in the database.
following: prints all feeds followed by the current user.
login <user>: sets given user to the current user.
register <userName>: adds user to the database.
reset: wipes all database tables.
unfollow: makes current user unfollow a feed.
users: prints all usernames, highlighting the currently logged in.


