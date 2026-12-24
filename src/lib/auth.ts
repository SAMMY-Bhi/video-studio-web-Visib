import {databaseEnabled,dbQuery} from "./db";
import {createHmac,randomBytes,scrypt as scryptCallback,timingSafeEqual} from "node:crypto";
import {mkdir,readFile,writeFile,rename,unlink} from "node:fs/promises";
import path from "node:path";
import type {NextResponse} from "next/server";
const scrypt=(password:string,salt:Buffer,length:number)=>new Promise<Buffer>((resolve,reject)=>scryptCallback(password,salt,length,(error,key)=>error?reject(error):resolve(key as Buffer)));
export type User={id:string;email:string;passwordHash:string;createdAt:string};
export type PublicUser={id:string;email:string;createdAt:string};
const COOKIE="scriptcut_session",SESSION_SECONDS=60*60*24*7;
const root=path.resolve(process.env.USERS_DIR||path.join(process.cwd(),"data","users"));
const db=path.join(root,"users.json");
let writeQueue:Promise<unknown>=Promise.resolve();
function secret(){const value=process.env.AUTH_SECRET;if(!value||Buffer.byteLength(value)<32)throw new Error("AUTH_SECRET must contain at least 32 characters");return value}
async function readUsers():Promise<User[]>{if(databaseEnabled()){const result=await dbQuery<{id:string;email:string;password_hash:string;created_at:string}>("SELECT id,email,password_hash,created_at FROM users");return result.rows.map(row=>({id:row.id,email:row.email,passwordHash:row.password_hash,createdAt:new Date(row.created_at).toISOString()}))}await mkdir(root,{recursive:true,mode:0o700});try{const value=JSON.parse(await readFile(db,"utf8"));return Array.isArray(value)?value.filter(x=>x&&typeof x.id==="string"&&typeof x.email==="string"&&typeof x.passwordHash==="string"):[]}catch{return []}}
async function mutateUsers<T>(fn:(users:User[])=>T|Promise<T>):Promise<T>{
 const task=writeQueue.then(async()=>{const users=await readUsers();const result=await fn(users);const temp=path.join(root,".users."+randomBytes(8).toString("hex")+".tmp");try{await writeFile(temp,JSON.stringify(users,null,2),{encoding:"utf8",mode:0o600,flag:"wx"});await rename(temp,db)}catch(error){await unlink(temp).catch(()=>undefined);throw error}return result});
 writeQueue=task.catch(()=>undefined);return task;
}
const publicUser=(u:User):PublicUser=>({id:u.id,email:u.email,createdAt:u.createdAt});
function sign(payload:string){return createHmac("sha256",secret()).update(payload).digest("base64url")}
export function createSessionToken(userId:string){const payload=Buffer.from(JSON.stringify({sub:userId,exp:Math.floor(Date.now()/1000)+SESSION_SECONDS})).toString("base64url");return payload+"."+sign(payload)}
export async function getUserFromToken(token:string|undefined):Promise<PublicUser|null>{
 if(!token)return null;const [payload,signature,...extra]=token.split(".");if(!payload||!signature||extra.length)return null;
 let expected:string;try{expected=sign(payload)}catch{return null}
 const a=Buffer.from(signature),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try{const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));if(typeof data.sub!=="string"||!Number.isInteger(data.exp)||data.exp<=Date.now()/1000)return null;const user=(await readUsers()).find(x=>x.id===data.sub);return user?publicUser(user):null}catch{return null}
}
export async function getCurrentUser(request:Request){const raw=request.headers.get("cookie")||"";const token=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);return getUserFromToken(token)}
export function attachSession(response:NextResponse,userId:string){response.cookies.set(COOKIE,createSessionToken(userId),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:SESSION_SECONDS});return response}
export function clearSession(response:NextResponse){response.cookies.set(COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});return response}
export function isSameOrigin(request:Request){const origin=request.headers.get("origin");if(!origin)return false;const host=request.headers.get("x-forwarded-host")||request.headers.get("host");const proto=(request.headers.get("x-forwarded-proto")||new URL(request.url).protocol.replace(":","")).split(",")[0].trim();if(!host)return origin===new URL(request.url).origin;return origin===proto+"://"+host.split(",")[0].trim()}
export async function registerUser(emailInput:string,password:string):Promise<PublicUser>{
 secret();const email=emailInput.trim().toLowerCase();if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error("Enter a valid email address");
 if(password.length<12||password.length>128)throw new Error("Password must be 12–128 characters long");
 const salt=randomBytes(16),derived=await scrypt(password,salt,64) as Buffer;
 const user:User={id:randomBytes(16).toString("hex"),email,passwordHash:salt.toString("hex")+":"+derived.toString("hex"),createdAt:new Date().toISOString()};if(databaseEnabled()){try{await dbQuery("INSERT INTO users(id,email,password_hash,created_at) VALUES($1,$2,$3,$4)",[user.id,user.email,user.passwordHash,user.createdAt])}catch(error){if((error as {code?:string}).code==="23505")throw new Error("An account with this email already exists");throw error}return publicUser(user)}return mutateUsers(users=>{if(users.some(u=>u.email===email))throw new Error("An account with this email already exists");users.push(user);return publicUser(user)});
}
export async function authenticateUser(emailInput:string,password:string):Promise<PublicUser|null>{
 secret();const email=emailInput.trim().toLowerCase(),user=(await readUsers()).find(u=>u.email===email);if(!user)return null;
 const [saltHex,hashHex]=user.passwordHash.split(":");if(!saltHex||!hashHex)return null;
 const actual=await scrypt(password,Buffer.from(saltHex,"hex"),64) as Buffer,expected=Buffer.from(hashHex,"hex");
 return actual.length===expected.length&&timingSafeEqual(actual,expected)?publicUser(user):null;
}
