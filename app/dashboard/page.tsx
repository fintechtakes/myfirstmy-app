"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

type RequestRow = {
  id: string;
  title: string;
  status: string;
  preferred_time: string | null;
  image_urls: string[] | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<RequestRow[]>([]);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // If no user, send to /auth
      if (!user) {
        router.push("/auth");
        return;
      }

      // Fetch this user's requests
      const { data, error } = await supabase
        .from("requests")
        .select("id, title, status, preferred_time, image_urls")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setRequests(data as RequestRow[]);
      }

      setLoading(false);
    };

    load();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/auth");
  };

  if (loading) {
    return <p className="p-4">Loading...</p>;
  }

  return (
    <main className="max-w-2xl mx-auto py-8 space-y-4 px-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your electrician requests</h1>
        <div className="space-x-2">
          <Link
            href="/new-request"
            className="border border-gray-300 rounded px-3 py-1 text-sm hover:bg-gray-50"
          >
            New request
          </Link>
          <button
            onClick={handleLogout}
            className="border border-gray-300 rounded px-3 py-1 text-sm hover:bg-gray-50"
          >
            Log out
          </button>
        </div>
      </header>

      {requests.length === 0 && (
        <p className="text-sm text-gray-600">
          You have no requests yet. Click "New request" to create one.
        </p>
      )}

      <ul className="space-y-3">
        {requests.map(req => (
          <li key={req.id} className="border border-gray-300 rounded p-3 hover:bg-gray-50">
            <Link href={`/requests/${req.id}`} className="block">
              <div className="flex gap-3">
                {req.image_urls && req.image_urls.length > 0 && (
                  <img
                    src={req.image_urls[0]}
                    alt="Preview"
                    className="w-16 h-16 object-cover rounded border border-gray-200"
                  />
                )}
                <div className="flex-1">
                  <div className="font-medium text-sm">{req.title}</div>
                  <div className="text-xs text-gray-600">
                    Status: {req.status}
                  </div>
                  {req.preferred_time && (
                    <div className="text-xs text-gray-600">
                      Preferred:{" "}
                      {new Date(req.preferred_time).toLocaleString()}
                    </div>
                  )}
                  {req.image_urls && req.image_urls.length > 0 && (
                    <div className="text-xs text-gray-500 mt-1">
                      {req.image_urls.length} photo{req.image_urls.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
