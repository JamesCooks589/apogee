import { useState } from "react";

/** For a button that goes in to look at a model, which may take a moment to load or fail to. */
export function useApproach(approach: () => Promise<void>) {
  const [model, setModel] = useState<"loading" | "failed">();
  const start = () => {
    setModel("loading");
    approach().then(
      () => setModel(undefined),
      (error: unknown) => {
        console.error(error);
        setModel("failed");
      },
    );
  };
  return [model, start] as const;
}
