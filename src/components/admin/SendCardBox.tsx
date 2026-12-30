import { editLinkAction } from "@/app/admin/order-actions";
import { editUrl } from "@/lib/edit-links";
import { createAdminClient } from "@/lib/supabase/admin";
import { profileUrl } from "@/lib/utils";
import { CopyButton } from "./CopyButton";

/** A ready-to-paste message with the card link and the owner's private edit link. */
export async function SendCardBox({ profile }: { profile: { id: string; profile_id: string; full_name: string } }) {
  const { data, error } = await createAdminClient().from("profile_edit_links").select("token").eq("profile_uuid", profile.id).maybeSingle();
  const card = profileUrl(profile.profile_id);
  const edit = data ? editUrl(data.token as string) : "";
  const first = profile.full_name.trim().split(/\s+/)[0];
  const message = [
    `Hi ${first}! Your digital card is ready 🎉`,
    card,
    ...(edit ? ["", "To change your details, use this private link (please don't share it):", edit] : []),
  ].join("\n");

  return (
    <div>
      <p className="text-sm font-bold">Send it to the owner</p>
      <p className="mt-2 whitespace-pre-wrap break-all rounded-xl bg-mist px-3 py-2.5 text-sm">{message}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyButton value={message} label="Copy message" />
        <a href={card} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold hover:bg-mist">Open card</a>
        {!error && (
          <form action={editLinkAction}>
            <input type="hidden" name="profile_uuid" value={profile.id} />
            {edit && <input type="hidden" name="reset" value="1" />}
            <button type="submit" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 underline hover:text-ink">{edit ? "Replace edit link (old one stops working)" : "Create edit link"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
