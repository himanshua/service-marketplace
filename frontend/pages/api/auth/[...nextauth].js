import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// Simple standard NextAuth handler. Keep a dev fallback secret so local
// production-mode runs don't fail with NO_SECRET. In real production set
// NEXTAUTH_SECRET to a secure value in the environment.
export default NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET || process.env.SECRET || 'dev-local-secret-change-me',
});