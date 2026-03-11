"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import { useNear } from "@/contexts/NearContext";
import { DISCOURSE_BASE_URL } from "@/constants/discourse";
import { Button } from "@/components/ui/button";

interface DiscourseConnectProps {
  onLinked: (username: string, authToken: string) => void;
  linkedUsername?: string | null;
}

export default function DiscourseConnect({
  onLinked,
  linkedUsername,
}: DiscourseConnectProps) {
  const { signedAccountId, signIn } = useNear();
  const isWalletReady = Boolean(signedAccountId);

  const [step, setStep] = useState<"idle" | "authorizing" | "verifying">(
    "idle"
  );
  const [authUrl, setAuthUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);

  // Use ref to avoid stale closure over onLinked
  const onLinkedRef = useRef(onLinked);
  onLinkedRef.current = onLinked;

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;

      if (event.data?.type === "discourse-linked") {
        const { username } = event.data;
        toast.success(`Verified as @${username}`);
        onLinkedRef.current(username, "");
        popupRef.current?.close();
        popupRef.current = null;
        setStep("idle");
        setError(null);
        setAuthUrl("");
      } else if (event.data?.type === "discourse-error") {
        setError(event.data.error);
        toast.error(event.data.error);
        setStep("authorizing");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      popupRef.current?.close();
    };
  }, []);

  const resetState = () => {
    popupRef.current?.close();
    popupRef.current = null;
    setStep("idle");
    setError(null);
    setAuthUrl("");
  };

  const startLinking = async () => {
    if (!isWalletReady) {
      setError("Please connect your wallet first.");
      return;
    }

    setStep("authorizing");
    setError(null);

    try {
      const { data } = await axios.post<{ authUrl: string; nonce: string }>(
        "/api/discourse/init"
      );

      setAuthUrl(data.authUrl);

      const popup = window.open(data.authUrl, "_blank");
      popupRef.current = popup;

      if (!popup || popup.closed) {
        setError("Popup blocked. Please allow popups to continue.");
        resetState();
      }
    } catch {
      setError("Failed to initialize. Please try again.");
      resetState();
    }
  };

  // Already linked
  if (linkedUsername) {
    return (
      <div>
        <h4 className="font-semibold text-xs mb-1 text-secondary">
          Discourse
        </h4>
        <div className="flex items-center gap-2 rounded-md border border-line bg-tertiary/5 px-3 py-2 text-sm">
          <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
          <a
            href={`${DISCOURSE_BASE_URL}/u/${linkedUsername}`}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 hover:underline"
          >
            @{linkedUsername}
          </a>
        </div>
      </div>
    );
  }

  // Idle
  if (step === "idle") {
    return (
      <div>
        <h4 className="font-semibold text-xs mb-1 text-secondary">
          Discourse
        </h4>
        {error && <p className="text-xs text-red-600 mb-1">{error}</p>}
        {isWalletReady ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-start"
            onClick={startLinking}
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            Verify Username
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-start text-secondary"
            onClick={() => signIn()}
          >
            Connect wallet to link Discourse
          </Button>
        )}
      </div>
    );
  }

  // Authorizing — waiting for callback
  return (
    <div>
      <h4 className="font-semibold text-xs mb-1 text-secondary">Discourse</h4>
      {error && <p className="text-xs text-red-600 mb-1">{error}</p>}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 justify-start"
          disabled={step === "verifying"}
          onClick={() => authUrl && window.open(authUrl, "_blank")}
        >
          {step === "verifying"
            ? "Verifying..."
            : "Waiting for authorization..."}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={resetState}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
