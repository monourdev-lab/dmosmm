"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// This page now serves as a lightweight redirect into the user
// notifications center, replacing the old "News and Updates" feed.
export default function NewsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.replace("/login");
      return;
    }
    // Redirect authenticated users to the unified notifications page
    router.replace("/notifications");
  }, [session, status, router]);

  // Simple fallback while redirect occurs
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-3" />
        <p className="text-accent-700 dark:text-gray-300">
          جارٍ نقلك إلى مركز الإشعارات...
        </p>
      </div>
    </div>
  );
}
