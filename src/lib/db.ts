import {Pool, type QueryResultRow} from "pg";

type DbGlobal=typeof globalThis&{__scriptcutPool?:Pool;__scriptcutSchema?:Promise<void>};
const state=globalThis as DbGlobal;
export function databaseEnabled(){return Boolean(process.env.DATABASE_URL)}
export function dbPool(){if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required for PostgreSQL storage");if(!state.__scriptcutPool)state.__scriptcutPool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DATABASE_SSL==="true"?{rejectUnauthorized:true}:undefined,max:Number(process.env.DB_POOL_MAX||10),idleTimeoutMillis:30000,connectionTimeoutMillis:10000});return state.__scriptcutPool}
export async function ensureDatabase(){if(!databaseEnabled())return;if(!state.__scriptcutSchema)state.__scriptcutSchema=(async()=>{const db=dbPool();await db.query(`
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS projects (
 id UUID PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 data JSONB NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS projects_user_updated_idx ON projects(user_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS resource_owners (
 kind TEXT NOT NULL CHECK (kind IN ('audio','render')),
 resource_id TEXT NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 PRIMARY KEY(kind, resource_id)
);
CREATE INDEX IF NOT EXISTS resource_owners_user_idx ON resource_owners(user_id, kind);
`);})();try{await state.__scriptcutSchema}catch(error){state.__scriptcutSchema=undefined;throw error}}
export async function dbQuery<T extends QueryResultRow=QueryResultRow>(sql:string,values:unknown[]=[]){await ensureDatabase();return dbPool().query<T>(sql,values)}
