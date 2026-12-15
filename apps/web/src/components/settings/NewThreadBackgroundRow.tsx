import { T, useGT } from "gt-react";

import { useLocalStorage } from "../../hooks/useLocalStorage";
import {
  UNSPLASH_ACCESS_KEY_STORAGE_KEY,
  UnsplashAccessKeySchema,
} from "../newThreadBackground/unsplash";
import { Input } from "../ui/input";
import { SettingResetButton, SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

export function NewThreadBackgroundRow() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const [accessKey, setAccessKey] = useLocalStorage(
    UNSPLASH_ACCESS_KEY_STORAGE_KEY,
    "",
    UnsplashAccessKeySchema,
  );
  return (
    <SettingsRow
      {...searchableSetting("new-thread-background")}
      devicePreference
      description={
        <T>
          Show a photo of Japan, New Zealand or alpacas behind new threads. Paste the access key of
          an app from{" "}
          <a
            href="https://unsplash.com/oauth/applications"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Unsplash Developers
          </a>
          .
        </T>
      }
      resetAction={
        accessKey ? (
          <SettingResetButton
            ariaLabel={gt`Remove the Unsplash access key`}
            onClick={() => setAccessKey("")}
          />
        ) : null
      }
      control={
        <div className="w-full sm:w-64">
          <Input
            size="sm"
            value={accessKey}
            onChange={(event) => setAccessKey(event.currentTarget.value)}
            placeholder={gt`Unsplash access key`}
            aria-label={gt`Unsplash access key`}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      }
    />
  );
}
