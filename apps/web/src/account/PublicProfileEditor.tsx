import { useEffect, useState } from "react";
import type { CommunityDeckSummary } from "@aegis/shared/decks/community";
import type { CommunityProfileCustomization } from "@aegis/shared/decks/CommunityProfileCustomization";
import { accountApi } from "@/account/client";
import { communityApi } from "@/community/client";
import { Button, Switch } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { DeckCoverPicker } from "@/screens/DeckCoverPicker";

type PublicProfileEditorParams = { accountId: string };

type Editor = CommunityProfileCustomization & {
  decks: CommunityDeckSummary[];
  publicStats: boolean;
  sourceDeckId: string | null;
};

export function PublicProfileEditor({ accountId }: PublicProfileEditorParams) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [editor, setEditor] = useState<Editor>();
  const [pickerCards, setPickerCards] = useState<string[]>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([communityApi.player(accountId), accountApi.preferences()])
      .then(([player, preferences]) => {
        if (!active) {
          return;
        }
        const decks = [...(player.showcaseDeck ? [player.showcaseDeck] : []), ...player.decks];
        setEditor({
          decks,
          publicStats: preferences.publicProfileStats === true,
          showcaseDeckId: player.showcaseDeck?.id ?? null,
          favoriteCardId: player.favoriteCardId,
          sourceDeckId: decks[0]?.id ?? null,
        });
      })
      .catch(() => {
        if (active) {
          setUnavailable(true);
        }
      });
    return () => {
      active = false;
    };
  }, [accountId]);

  async function run(work: () => Promise<Partial<Editor>>) {
    setBusy(true);
    setFailed(false);
    try {
      const changes = await work();
      setEditor((current) => current && { ...current, ...changes });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function saveCustomization(current: Editor, changes: Partial<CommunityProfileCustomization>) {
    return run(() =>
      communityApi.customizeProfile({
        showcaseDeckId: current.showcaseDeckId,
        favoriteCardId: current.favoriteCardId,
        ...changes,
      }),
    );
  }

  function openPicker(sourceDeckId: string) {
    void run(async () => {
      const deck = await communityApi.deck(sourceDeckId);
      setPickerCards([...deck.mainDeck, ...deck.eggDeck]);
      return {};
    });
  }

  if (unavailable) {
    return null;
  }
  return (
    <section className="profile-public" aria-labelledby="profile-public-title">
      <div>
        <h2 id="profile-public-title">{t("publicProfile.editorTitle")}</h2>
        <p>{t("publicProfile.editorHint")}</p>
      </div>
      {editor ? (
        <>
          <Switch
            checked={editor.publicStats}
            disabled={busy}
            label={t("publicProfile.showStats")}
            onChange={(publicProfileStats) =>
              void run(async () => ({
                publicStats: (await accountApi.updatePreferences({ publicProfileStats })).publicProfileStats === true,
              }))
            }
          />
          {editor.decks.length === 0 ? (
            <p>{t("publicProfile.noPublicDecks")}</p>
          ) : (
            <div className="profile-public__fields">
              <label>
                {t("publicProfile.showcaseLabel")}
                <select
                  disabled={busy}
                  value={editor.showcaseDeckId ?? ""}
                  onChange={(event) => void saveCustomization(editor, { showcaseDeckId: event.target.value || null })}
                >
                  <option value="">{t("publicProfile.noShowcase")}</option>
                  {editor.decks.map((deck) => (
                    <option key={deck.id} value={deck.id}>
                      {deck.name}
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className="profile-public__banner">
                <legend>{t("publicProfile.bannerLabel")}</legend>
                <span className="profile-public__current">
                  {editor.favoriteCardId ? getCardName(editor.favoriteCardId) : t("publicProfile.noBanner")}
                </span>
                <div className="profile-public__banner-actions">
                  <label>
                    {t("publicProfile.bannerSource")}
                    <select
                      disabled={busy}
                      value={editor.sourceDeckId ?? ""}
                      onChange={(event) => setEditor({ ...editor, sourceDeckId: event.target.value })}
                    >
                      {editor.decks.map((deck) => (
                        <option key={deck.id} value={deck.id}>
                          {deck.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy || !editor.sourceDeckId}
                    onClick={() => editor.sourceDeckId && openPicker(editor.sourceDeckId)}
                  >
                    {t("publicProfile.chooseBanner")}
                  </Button>
                  {editor.favoriteCardId ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void saveCustomization(editor, { favoriteCardId: null })}
                    >
                      {t("publicProfile.clearBanner")}
                    </Button>
                  ) : null}
                </div>
              </fieldset>
            </div>
          )}
        </>
      ) : null}
      {failed ? <p role="alert">{t("publicProfile.saveFailed")}</p> : null}
      {editor && pickerCards ? (
        <DeckCoverPicker
          cardIds={pickerCards}
          coverCardId={editor.favoriteCardId ?? undefined}
          arts={{}}
          onChoose={(favoriteCardId) => {
            setPickerCards(undefined);
            void saveCustomization(editor, { favoriteCardId });
          }}
          onClose={() => setPickerCards(undefined)}
        />
      ) : null}
    </section>
  );
}
