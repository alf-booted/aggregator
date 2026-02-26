import { XMLParser } from "fast-xml-parser";

type rssType = {
    title: string;
    link: string;
    description: string;
    pubDate?: any;
};

export async function fetchFeed(feedURL: string): Promise<{metadata:rssType,items:rssType[]}>{
  const response = await fetch(
    feedURL,{
    headers: {
      "User-Agent": "gator"
    }
  });
  const bodyText = await response.text();
  const psr: XMLParser = new XMLParser();
  const fullObj = psr.parse(bodyText);
  if (!("rss" in fullObj)){
    throw Error("Could not identify RSS data.");
  }
  const obj = fullObj.rss;
  //console.log(obj);
  if (!("channel" in obj)){
    throw Error('"channel" field missing in XML.');
  }
  for (const field of ["title","link","description"]){
    if (!(field in obj.channel)){
      throw Error(`field "channel.${field}" not found.`);
    }
  }
  const metadata = {
    title: obj.channel.title,
    link: obj.channel.link,
    description: obj.channel.description
  }

  let items: any[];
  if ("item" in obj.channel){
    if(Array.isArray(obj.channel.item)){
        items = [...obj.channel.item];
    } else {
        items = [obj.channel.item];
    }
  }
  else items = [];
  const newItems: any[] = [];
  let b: Boolean = false;
  for (const item of items){
    b = false;
    for (const field of ["title", "link", "description", "pubDate"]){
      if (!(field in item)){
        b = true;
        break;
      }
    }
    if (!b) newItems.push(item);
  }
  return {
    metadata: metadata,
    items: newItems
  };
}