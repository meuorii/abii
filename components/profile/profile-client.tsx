"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Check, ShieldCheck, Trash2 } from "lucide-react";
import { Button, buttonClassNames } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { ProfilePictureCropModal } from "@/components/settings/profile-picture-crop-modal";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { useToast } from "@/components/ui/toast-provider";

type InitialUser = { name: string; email: string; profileImage: string; memberSince: string | null; verified: boolean };

const fieldClass = "mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-secondary-surface";
async function request(url: string, method: string, body?: unknown) {
  const response = await fetch(url, { method, ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

export function ProfileClient({ initialUser }: { initialUser: InitialUser }) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState(initialUser.name);
  const email = initialUser.email;
  const [profileImage, setProfileImage] = useState(initialUser.profileImage);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState("");
  const [nameError, setNameError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const savingRef = useRef(false);

  async function saveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName || normalizedName.length > 80) {
      const message = "Enter a name between 1 and 80 characters.";
      setNameError(message);
      toast({ kind: "warning", title: "Check your name" });
      return;
    }
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving("profile");
    setNameError("");
    try {
      const data = await request("/api/account/profile", "PATCH", { name: normalizedName, email });
      setName(data.user.name);
      window.dispatchEvent(new CustomEvent("abii-profile-name-updated", { detail: { name: data.user.name } }));
      toast({ kind: "success", title: "Profile updated!", message: "Your name has been saved successfully." });
    } catch (error) {
      toast({ kind: "error", title: "Could not update your profile", message: error instanceof Error ? error.message : "Could not update your name. Try again." });
    } finally { savingRef.current = false; setSaving(""); }
  }

  async function selectPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast({ kind: "warning", title: "Choose a supported photo", message: "Choose a JPG, PNG, or WebP image." });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast({ kind: "warning", title: "Photo is too large", message: "Choose an image no larger than 15 MB." });
      return;
    }
    if (typeof createImageBitmap !== "function") {
      toast({ kind: "error", title: "Could not check this photo", message: "Your browser cannot validate this image. Try another browser." });
      return;
    }
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(file);
      if (bitmap.width > 6000 || bitmap.height > 6000 || bitmap.width * bitmap.height > 20_000_000) {
        toast({ kind: "warning", title: "Photo dimensions are too large", message: "Choose an image within 6000 × 6000 pixels and 20 megapixels." });
        return;
      }
    } catch {
      toast({ kind: "error", title: "Could not open this photo", message: "This image could not be decoded. Choose another file." });
      return;
    } finally { bitmap?.close(); }
    setCropFile(file);
  }

  async function editSavedPhoto() {
    if (!profileImage || savingRef.current) return;
    savingRef.current = true;
    setSaving("photo");
    try {
      const response = await fetch(profileImage, { mode: "cors", credentials: "omit", cache: "no-store" });
      if (!response.ok) throw new Error("The saved photo could not be downloaded.");
      const blob = await response.blob();
      if (!["image/jpeg", "image/png", "image/webp"].includes(blob.type) || blob.size > 15 * 1024 * 1024) throw new Error("This saved image cannot be edited here. Choose the original photo again.");
      setCropFile(new File([blob], "saved-profile-photo", { type: blob.type }));
    } catch {
      toast({ kind: "error", title: "Could not open saved photo", message: "This hosted photo can’t be edited here. Choose the original image to crop it." });
    } finally { savingRef.current = false; setSaving(""); }
  }

  async function savePhoto(image: string) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving("photo");
    try {
      const data = await request("/api/account/profile-picture", "PATCH", { image });
      if (typeof data.profileImage !== "string" || !data.profileImage) throw new Error("The saved photo URL was missing. Please try again.");
      setProfileImage(data.profileImage);
      window.dispatchEvent(new CustomEvent("abii-profile-image-updated", { detail: { profileImage: data.profileImage } }));
      toast({ kind: "success", title: "Profile photo updated!", message: "Your new profile picture is saved and ready to go." });
    } catch (error) {
      toast({ kind: "error", title: "Could not update profile photo", message: error instanceof Error ? error.message : "Could not update your photo. Try again." });
      throw new Error("Your saved photo has not changed. Adjust the crop or try saving again.");
    } finally { savingRef.current = false; setSaving(""); }
  }

  async function removePhoto(): Promise<boolean> {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving("photo");
    try {
      await request("/api/account/profile-picture", "DELETE");
      setProfileImage("");
      window.dispatchEvent(new CustomEvent("abii-profile-image-updated", { detail: { profileImage: "" } }));
      toast({ kind: "success", title: "Profile photo removed.", message: "Your account is using its initials again." });
      return true;
    } catch (error) {
      toast({ kind: "error", title: "Could not remove profile photo", message: error instanceof Error ? error.message : "Could not remove your photo. Try again." });
      return false;
    } finally { savingRef.current = false; setSaving(""); }
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving("password");
    try {
      const data = await request("/api/account/password", "PATCH", { currentPassword, newPassword, confirmPassword });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      toast({ kind: "success", title: "Password changed successfully!", message: "For your security, please sign in again." });
      window.setTimeout(() => router.replace(data.redirectTo || "/login"), 1200);
    } catch (error) {
      toast({ kind: "error", title: "Could not change password", message: error instanceof Error ? error.message : "Could not change your password. Try again." });
    } finally { savingRef.current = false; setSaving(""); }
  }

  async function deleteAccount() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving("account");
    let deletionConfirmed = false;
    try {
      const data = await request("/api/account", "DELETE", { confirmation: "DELETE" });
      deletionConfirmed = true;
      toast({ kind: "success", title: "Account deleted.", message: "Your Abii account has been permanently removed." });
      window.setTimeout(() => router.replace(data.redirectTo || "/"), 900);
    } catch (error) {
      toast({ kind: "error", title: "Could not delete account", message: error instanceof Error ? error.message : "Your account could not be deleted. Try again." });
    } finally { if (!deletionConfirmed) { savingRef.current = false; setSaving(""); } }
  }

  const initial = name.trim().charAt(0).toUpperCase() || "A";

  return <div className="mx-auto w-full min-w-0 max-w-[1500px] space-y-4 px-4 py-4 pb-24 sm:space-y-5 sm:px-6 sm:py-6 xl:px-6 xl:py-7">
    <AbiiPageHero variant="profile" eyebrow={<p>A little about you</p>} title={<h1 className="abii-hero-heading">Your profile, <span className="abii-hero-emphasis">your space.</span></h1>} description={<p className="max-w-[48ch]">Manage your personal information and profile photo.</p>} mascotSrc="/dashboard-hero/profile-hero.png" mascotAlt="Abii the pink otter smiling and waving" />

    <ScrollReveal preset="card" delay={0.12}><section aria-labelledby="account-overview-heading" data-testid="account-overview" className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <h2 id="account-overview-heading" className="mb-4 text-base font-semibold tracking-[-0.02em] text-foreground">Account Overview</h2>
      <div className="grid min-w-0 items-center gap-5 sm:grid-cols-12 sm:gap-6">
        <div className="flex min-w-0 items-center gap-4 sm:col-span-7">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-surface bg-secondary-surface text-2xl font-bold text-primary shadow-[0_2px_10px_rgba(47,41,48,0.08)] sm:h-[88px] sm:w-[88px]">{profileImage ? <Image key={profileImage} src={profileImage} alt={`${name || "Account"} profile photo`} fill sizes="88px" unoptimized className="object-cover" /> : initial}</div>
          <div className="min-w-0"><p className="break-words text-lg font-semibold tracking-[-0.025em] text-foreground sm:text-xl">{name || "Abii learner"}</p><p className="mt-1 break-all text-sm text-muted">{email}</p><div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"><span className={`inline-flex items-center gap-1.5 font-medium ${initialUser.verified ? "text-success-text" : "text-muted"}`}>{initialUser.verified && <ShieldCheck aria-hidden="true" className="h-4 w-4" />}{initialUser.verified ? "Email verified" : "Email not verified"}</span>{initialUser.memberSince && <span className="text-muted">Member since {initialUser.memberSince}</span>}</div></div>
        </div>
        <div className="min-w-0 border-t border-border pt-4 sm:col-span-5 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="flex items-center gap-2"><Camera aria-hidden="true" className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold text-foreground">Profile Photo</h3></div>
          <p className="mt-1 text-xs leading-5 text-muted">JPG, PNG, or WebP. Up to 15 MB and 20 megapixels.</p>
          <div className="mt-3 grid min-w-0 grid-cols-2 gap-2">
            <label className={`${buttonClassNames({ variant: "primary", size: "md" })} relative col-span-2 min-w-0 cursor-pointer ${saving ? "pointer-events-none opacity-60" : ""}`}><Camera aria-hidden="true" className="h-4 w-4 shrink-0" />{saving === "photo" ? "Updating Photo…" : profileImage ? "Change Photo" : "Choose Photo"}<input name="profilePhoto" aria-label="Choose profile photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={Boolean(saving)} onChange={selectPhoto} /></label>
            {profileImage && <><Button type="button" variant="outline" size="sm" disabled={Boolean(saving)} onClick={() => void editSavedPhoto()} className="min-w-0">Edit Crop</Button><Button type="button" variant="outline" size="sm" disabled={Boolean(saving)} onClick={() => setConfirmRemovePhoto(true)} className="min-w-0 border-primary">Remove Photo</Button></>}
          </div>
        </div>
      </div>
    </section></ScrollReveal>

    <div className="grid min-w-0 items-stretch gap-3 sm:gap-4 lg:grid-cols-12">
      <ScrollReveal preset="card" className="min-w-0 lg:col-span-6"><section aria-labelledby="personal-info-heading" data-testid="personal-information" className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="border-b border-border pb-4"><h2 id="personal-info-heading" className="text-base font-semibold tracking-[-0.02em] text-foreground">Personal Information</h2><p className="mt-1 text-sm leading-5 text-muted">Manage the name shown across your account.</p></div>
        <form onSubmit={saveName} className="flex min-w-0 flex-1 flex-col gap-4 pt-4">
          <div><label htmlFor="profileName" className="text-sm font-semibold text-foreground">Full name</label><input id="profileName" name="name" autoComplete="name" maxLength={80} required value={name} aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "profileNameError" : undefined} onChange={(event) => { setName(event.target.value); setNameError(""); }} className={fieldClass} />{nameError && <p id="profileNameError" role="alert" className="mt-1.5 text-sm text-error-text">{nameError}</p>}</div>
          <div><label htmlFor="profileEmail" className="text-sm font-semibold text-foreground">Email address — read only</label><div className="relative"><input id="profileEmail" name="email" type="email" autoComplete="email" value={email} readOnly aria-readonly="true" className={`${fieldClass} pr-11 text-muted`} /><Check aria-hidden="true" className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-success-text" /></div><p className="mt-1.5 text-xs leading-5 text-muted">Email changes require a separate verification process.</p></div>
          <div className="mt-auto flex justify-end border-t border-border pt-4"><Button type="submit" disabled={Boolean(saving)}>{saving === "profile" ? "Saving Name…" : "Save Name"}</Button></div>
        </form>
      </section></ScrollReveal>

      <ScrollReveal preset="card" delay={0.12} className="min-w-0 lg:col-span-6"><section aria-labelledby="security-heading" data-testid="password-security" className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="border-b border-border pb-4"><h2 id="security-heading" className="text-base font-semibold tracking-[-0.02em] text-foreground">Password &amp; Security</h2><p className="mt-1 text-sm leading-5 text-muted">Changing your password signs you out on this browser.</p></div>
        <form onSubmit={changePassword} className="flex min-w-0 flex-1 flex-col gap-4 pt-4">
          <div><label htmlFor="currentPassword" className="text-sm font-semibold text-foreground">Current password</label><input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={fieldClass} /></div>
          <div><label htmlFor="newPassword" className="text-sm font-semibold text-foreground">New password</label><input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={fieldClass} /><p className="mt-1.5 text-xs text-muted">Use at least 8 characters.</p></div>
          <div><label htmlFor="confirmPassword" className="text-sm font-semibold text-foreground">Confirm new password</label><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={fieldClass} /></div>
          <div className="mt-auto border-t border-border pt-4"><p className="mb-3 text-xs leading-5 text-muted">You’ll need to sign in again after a successful password change.</p><Button type="submit" variant="secondary" disabled={Boolean(saving)}>{saving === "password" ? "Changing Password…" : "Change Password"}</Button></div>
        </form>
      </section></ScrollReveal>
    </div>

    <ScrollReveal preset="card" className="min-w-0"><section aria-labelledby="danger-zone-heading" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-surface text-primary" aria-hidden="true"><Trash2 className="h-4 w-4" /></span><div className="min-w-0"><h2 id="danger-zone-heading" className="text-sm font-semibold text-foreground">Delete Account</h2><p className="mt-1 max-w-[65ch] text-xs leading-5 text-muted">Permanently removes your account, settings, study materials, history, badge awards, notifications, and sessions. This can’t be undone.</p></div></div>
      <Button type="button" variant="outline" disabled={Boolean(saving)} onClick={() => { setDeleteText(""); setConfirmDelete(true); }} className="shrink-0 border-primary">Delete Account</Button>
    </section></ScrollReveal>

    {cropFile && <ProfilePictureCropModal file={cropFile} onClose={() => setCropFile(null)} onSave={savePhoto} />}

    <Modal presentation="editorial" open={confirmRemovePhoto} onClose={() => { if (!saving) setConfirmRemovePhoto(false); }} action="delete" alert busy={saving === "photo"} title="Remove Profile Photo?" description="Your saved photo will be removed from your account." footer={<><button type="button" disabled={saving === "photo"} onClick={() => setConfirmRemovePhoto(false)} className={modalCancelClass}>Cancel</button><button type="button" disabled={saving === "photo"} onClick={() => { void removePhoto().then((removed) => { if (removed) setConfirmRemovePhoto(false); }); }} className={modalDangerClass}><ModalButtonContent loading={saving === "photo"} label="Remove Photo" loadingLabel="Removing Photo…" /></button></>}>
      <p className="text-sm leading-6 text-muted">Your initials will appear in place of the profile photo. This won’t change your name or other account details.</p>
    </Modal>

    <Modal presentation="editorial" open={confirmDelete} onClose={() => { if (!saving) setConfirmDelete(false); }} action="delete" alert busy={saving === "account"} title="Delete your account?" description="This permanently removes your Abii account and associated data." footer={<><button type="button" disabled={saving === "account"} onClick={() => setConfirmDelete(false)} className={modalCancelClass}>Cancel</button><button type="button" disabled={saving === "account" || deleteText !== "DELETE"} onClick={() => void deleteAccount()} className={modalDangerClass}><ModalButtonContent loading={saving === "account"} label="Delete Account" loadingLabel="Deleting Account…" /></button></>}>
      <p className="text-sm leading-6 text-muted">Your account, settings, profile, study materials, review history, quiz sessions, badge awards, notifications, and saved announcements will be permanently deleted. You will be signed out. This action cannot be undone.</p>
      <label htmlFor="deleteAccountConfirm" className="mt-4 block text-sm font-semibold text-foreground">Type DELETE to confirm</label>
      <input id="deleteAccountConfirm" name="confirmation" value={deleteText} onChange={(event) => setDeleteText(event.target.value)} className={fieldClass} placeholder="DELETE" autoComplete="off" />
    </Modal>
  </div>;
}
