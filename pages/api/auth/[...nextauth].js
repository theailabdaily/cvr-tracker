import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    // Block sign-in for emails outside the allowed domain.
    async signIn({ user }) {
      const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN;
      if (!allowedDomain) return true; // no restriction set
      const email = user?.email || "";
      return email.toLowerCase().endsWith(`@${allowedDomain.toLowerCase()}`);
    },
    async session({ session, token }) {
      if (token?.sub) session.userId = token.sub;
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
};

export default NextAuth(authOptions);
