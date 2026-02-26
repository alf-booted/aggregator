import fs from "fs";

import os from "os";
import path from "path";


export type Config = {
  dbUrl: string;
  currentUserName: string;
};

export function setUser(currentUserName: string):void{
  const cfg = {
    dbUrl: readConfig().dbUrl,
    currentUserName: currentUserName
  };
  writeConfig(cfg);
}

export function readConfig():Config {
  const filePath = path.join(os.homedir(), ".gatorconfig.json");
  const str = fs.readFileSync(filePath, {encoding:"utf-8"});
  const rawcfg = JSON.parse(str);
  return validateConfig(rawcfg);
}

function writeConfig(cfg: Config):void{
  const cfgstr = JSON.stringify({
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName
  });
  const filePath = path.join(os.homedir(), ".gatorconfig.json");
  fs.writeFileSync(filePath, cfgstr, {encoding:"utf-8"});
}

function validateConfig(rawcfg: any):Config{
  if (("db_url" in rawcfg) && ("current_user_name" in rawcfg)){
    return {
      dbUrl: rawcfg.db_url,
      currentUserName: rawcfg.current_user_name
    };
  }
  if ("db_url" in rawcfg){
    return {
      dbUrl: rawcfg.db_url,
      currentUserName: ""
    };
  }
  throw Error("Hey!");
}
