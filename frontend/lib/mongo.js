// filepath: c:\Users\Dell\Documents\ServiceMarketplace\frontend\lib\mongo.js
import { MongoClient } from "mongodb";

let clientPromise;//

  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.MONGODB_URL ||
    process.env.DATABASE_URL;

  const dbName =
    process.env.MONGODB_DB ||
    process.env.MONGO_DB ||
    process.env.MONGODB_DATABASE ||
    process.env.DB_NAME;
  const dbName = process.env.MONGODB_DB;
    throw new Error("Missing Mongo environment variables (MONGODB_URI/MONGODB_DB or aliases)");
    throw new Error("Missing MONGODB_URI or MONGODB_DB environment variables");
  }

  if (!clientPromise) {
    const client = new MongoClient(uri);
    clientPromise = client.connect().then((conn) => ({ conn, dbName }));
  }

  return clientPromise;
}

export async function getVisitorsCollection() {
  const { conn, dbName } = await getClient();
  return conn.db(dbName).collection("visitors");
}