"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import type { DiscourseVerifyResponse } from "@/lib/api/discourse/types";

function CallbackContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    "verifying"
  );
  const [message, setMessage] = useState("Verifying your Discourse account...");

  useEffect(() => {
    const payload = searchParams.get("payload");
    if (!payload) {
      setStatus("error");
      setMessage("No payload received from Discourse.");
      return;
    }

    axios
      .post<DiscourseVerifyResponse>(
        "/api/discourse/verify",
        { payload },
        { timeout: 15_000 }
      )
      .then(({ data }) => {
        setStatus("success");
        setMessage(`Verified as @${data.username}`);
        window.opener?.postMessage(
          { type: "discourse-linked", username: data.username },
          window.location.origin
        );
      })
      .catch((err) => {
        setStatus("error");
        const errMsg =
          axios.isAxiosError(err) && err.response?.data?.error
            ? err.response.data.error
            : "Verification failed. Please try again.";
        setMessage(errMsg);
        window.opener?.postMessage(
          { type: "discourse-error", error: errMsg },
          window.location.origin
        );
      });
  }, [searchParams]);

  return (
    <div className="text-center space-y-2">
      <p className="text-sm text-primary font-medium">{message}</p>
      {status !== "verifying" && (
        <p className="text-xs text-secondary">You can close this tab.</p>
      )}
    </div>
  );
}

export default function DiscourseCallbackPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Suspense
        fallback={
          <p className="text-sm text-secondary">Loading...</p>
        }
      >
        <CallbackContent />
      </Suspense>
    </div>
  );
}
