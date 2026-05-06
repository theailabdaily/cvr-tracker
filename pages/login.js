import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/router";
import { useEffect } from "react";

export default function Login() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const error = router.query.error;

  useEffect(() => {
    if (session) router.push("/");
  }, [session, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 max-w-sm w-full">
        <h1 className="text-2xl font-bold mb-1 text-gray-900">CVR Tracker</h1>
        <p className="text-gray-500 text-sm mb-6">
          Testbook internal dashboard. Sign in with your work Google account.
        </p>

        {error === "AccessDenied" && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            Access denied. This dashboard is restricted to{" "}
            <strong>@{process.env.NEXT_PUBLIC_ALLOWED_DOMAIN || "testbook.com"}</strong>{" "}
            email addresses.
          </div>
        )}

        <button
          onClick={() => signIn("google", { callbackUrl: "/" })}
          disabled={status === "loading"}
          className="w-full bg-gray-900 text-white py-2.5 px-4 rounded-lg hover:bg-gray-800 transition disabled:opacity-50 font-medium text-sm"
        >
          {status === "loading" ? "Loading…" : "Sign in with Google"}
        </button>
      </div>
    </div>
  );
}
