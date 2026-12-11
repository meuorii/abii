"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { CalendarDays, Camera, Eye, EyeOff, LockKeyhole, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button, buttonClassNames } from "@/components/ui/button";
import { Modal, modalCancelClass, modalDangerClass, modalPrimaryClass } from "@/components/ui/modal";
import { ModalButtonContent } from "@/components/ui/modal-button-content";
import { ProfilePictureCropModal } from "@/components/settings/profile-picture-crop-modal";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { AbiiPageHero } from "@/components/ui/abii-page-hero";
import { useToast } from "@/components/ui/toast-provider";
import { ProfileSkeleton } from "@/components/ui/main-page-skeletons";
import { watchDashboardArtwork } from "@/components/dashboard/dashboard-artwork";
import { profileLayout as layout } from "./profile-layout";

type InitialUser = { name: string; email: string; profileImage: string; memberSince: string | null; verified: boolean };

const fieldClass = layout.inputSize + " w-full min-w-0 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-secondary-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active aria-invalid:border-error aria-invalid:bg-error-bg disabled:bg-background disabled:text-muted";

function PasswordField({ label, help, id, ...input }: ComponentProps<"input"> & { label: string; id: string; help?: string }) {
  const [visible, setVisible] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const Icon = visible ? EyeOff : Eye;

  function toggleVisibility() {
    const element = field.current;
    const selection = element && document.activeElement === element
      ? [element.selectionStart, element.selectionEnd, element.selectionDirection] as const : null;
    setVisible(!visible);
    if (selection) requestAnimationFrame(() => {
      if (document.activeElement === element) element?.setSelectionRange(selection[0], selection[1], selection[2] ?? undefined);
    });
  }

  return <div className={layout.field}>
    <label htmlFor={id} className={layout.label}>{label}</label>
    <div className="relative min-w-0">
      <input {...input} ref={field} id={id} name={id} type={visible ? "text" : "password"} required
        aria-describedby={help ? id + "-help" : undefined} className={fieldClass + " pr-14"} />
      <Button type="button" variant="ghost" disabled={input.disabled} aria-label={(visible ? "Hide password" : "Show password") + " — " + label.toLowerCase()} aria-controls={id}
        onPointerDown={(event) => { if (document.activeElement === field.current) event.preventDefault(); }}
        onClick={toggleVisibility} className="absolute inset-y-0 right-0 w-12 px-0!">
        <Icon aria-hidden="true" className="size-5" />
      </Button>
    </div>
    {help && <p id={id + "-help"} className={layout.supporting}>{help}</p>}
  </div>;
}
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
  const [savedName, setSavedName] = useState(initialUser.name);
  const email = initialUser.email;
  const [profileImage, setProfileImage] = useState(initialUser.profileImage);
  const [failedImage, setFailedImage] = useState("");
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordReset, setPasswordReset] = useState(0);
  const [saving, setSaving] = useState("");
  const [nameError, setNameError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const savingRef = useRef(false);
  const hero = useRef<HTMLDivElement>(null);
  const [artwork, setArtwork] = useState<"pending" | "ready" | "failed">("pending");
  const ready = artwork !== "pending";

  useEffect(() => watchDashboardArtwork(hero.current?.querySelector("img") ?? null, setArtwork), []);

  async function saveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    const normalizedName = name.trim();
    if (!normalizedName || normalizedName.length > 80) {
      const message = "Enter a name between 1 and 80 characters.";
      setNameError(message);
      toast({ kind: "warning", title: "Check your name" });
      return;
    }
    savingRef.current = true;
    setSaving("profile");
    setNameError("");
    try {
      const data = await request("/api/account/profile", "PATCH", { name: normalizedName, email });
      if (typeof data.user?.name !== "string" || !data.user.name) throw new Error("The saved name was missing. Please try again.");
      setSavedName(data.user.name);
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
    if (!file || savingRef.current) return;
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
    savingRef.current = true;
    setSaving("checking-photo");
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(file);
      if (bitmap.width > 6000 || bitmap.height > 6000 || bitmap.width * bitmap.height > 20_000_000) {
        toast({ kind: "warning", title: "Photo dimensions are too large", message: "Choose an image within 6000 × 6000 pixels and 20 megapixels." });
        return;
      }
      setCropFile(file);
    } catch {
      toast({ kind: "error", title: "Could not open this photo", message: "This image could not be decoded. Choose another file." });
      return;
    } finally { bitmap?.close(); savingRef.current = false; setSaving(""); }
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
      setFailedImage("");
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

  function clearPasswords() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setPasswordReset((previous) => previous + 1);
  }

  function closePassword() {
    if (!passwordOpen || savingRef.current) return;
    clearPasswords();
    setPasswordOpen(false);
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordOpen || savingRef.current) return;
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    savingRef.current = true;
    setSaving("password");
    setPasswordError("");
    try {
      const data = await request("/api/account/password", "PATCH", { currentPassword, newPassword, confirmPassword });
      clearPasswords();
      toast({ kind: "success", title: "Password changed successfully!", message: "For your security, please sign in again." });
      window.setTimeout(() => router.replace(data.redirectTo || "/login"), 1200);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not change your password. Try again.";
      setPasswordError(message);
      toast({ kind: "error", title: "Could not change password", message });
      savingRef.current = false;
      setSaving("");
    }
  }

  async function deleteAccount() {
    if (savingRef.current || deleteText !== "DELETE") return;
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

  const initial = savedName.trim().charAt(0).toUpperCase() || "A";
  const busy = Boolean(saving);
  const passwordBusy = saving === "password";
  const passwordDisabled = !passwordOpen || busy;
  const VerifiedIcon = initialUser.verified ? ShieldCheck : ShieldAlert;

  return <div className="relative min-w-0" aria-busy={!ready}>
    {!ready && <><span role="status" className="sr-only">Loading profile</span><ProfileSkeleton /></>}
    <div className={layout.workspace + (ready ? "" : " invisible absolute inset-x-0 top-0")} inert={!ready} aria-hidden={!ready || undefined}>
      <div ref={hero} className={artwork === "failed" ? "[&_.abii-page-hero__mascot]:hidden" : undefined}>
        <AbiiPageHero variant="profile" eyebrow={<p>A little about you</p>} title={<h1 className="abii-hero-heading">Your profile, <span className="abii-hero-emphasis">your space.</span></h1>} description={<p className="max-w-[48ch]">Manage your personal information and profile photo.</p>} mascotSrc="/dashboard-hero/profile-hero.png" mascotAlt="Abii the pink otter smiling and waving" priority animateEntrance={ready} />
      </div>

      {ready && <div className={layout.container}>
        <div className={layout.accountGrid}>
          <div className={layout.identityBand}>
            <ScrollReveal preset="card" rootMargin="0px" revealOnFocus className="min-w-0">
              <section aria-labelledby="personal-identity-heading" data-testid="personal-identity" className={layout.card + " " + layout.sectionGap}>
                <h2 id="personal-identity-heading" className={layout.heading}>Your profile</h2>
                <div className={layout.identity}>
                  <div className={layout.avatar + " bg-secondary-surface text-[32px] font-semibold text-primary"}>
                    {profileImage && failedImage !== profileImage
                      ? <Image key={profileImage} src={profileImage} alt="" fill sizes="(min-width: 1280px) 112px, (min-width: 768px) 96px, 88px" unoptimized className="object-cover" onError={() => setFailedImage(profileImage)} />
                      : <span aria-hidden="true">{initial}</span>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xl leading-tight font-semibold wrap-anywhere text-foreground">{savedName.trim() || "Abii learner"}</p>
                    {savedName.trim() && <p className={layout.supporting + " mt-1"}>Abii learner</p>}
                  </div>
                </div>
                <div className="grid min-w-0 gap-2">
                  <label className={buttonClassNames({ className: "relative min-h-12! w-full min-w-0 cursor-pointer text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary-active has-[:disabled]:pointer-events-none has-[:disabled]:opacity-50" })}>
                    <Camera aria-hidden="true" className="size-4 shrink-0" />
                    {saving === "checking-photo" ? "Checking Photo…" : saving === "photo" ? "Updating Photo…" : profileImage ? "Change Photo" : "Choose Photo"}
                    <input name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-help" className="sr-only" disabled={busy} onChange={selectPhoto} />
                  </label>
                  {profileImage && <div className={layout.secondaryActions}>
                    <Button variant="ghost" disabled={busy} onClick={() => void editSavedPhoto()} className="min-h-12! px-2!">Edit Crop</Button>
                    <Button variant="ghost" disabled={busy} onClick={() => setConfirmRemovePhoto(true)} className="min-h-12! px-2!">Remove Photo</Button>
                  </div>}
                  <p id="profile-photo-help" className={layout.supporting + " text-center"}>JPG, PNG, or WebP. Up to 15 MB.<span className="sr-only"> Maximum dimensions 6000 × 6000 pixels and 20 megapixels.</span></p>
                </div>
              </section>
            </ScrollReveal>

            <ScrollReveal preset="card" delay={0.12} rootMargin="0px" revealOnFocus className="min-w-0">
              <section aria-labelledby="account-verification-heading" data-testid="account-verification" className={layout.card + " " + layout.sectionGap}>
                <h2 id="account-verification-heading" className={layout.heading}>Account verification</h2>
                <div className={layout.verificationRow}>
                  <span className={layout.verificationIcon + (initialUser.verified ? " bg-success-bg text-success" : " bg-warning-bg text-warning-text")}>
                    <VerifiedIcon aria-hidden="true" className="size-6" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <p className={"text-sm font-semibold wrap-anywhere " + (initialUser.verified ? "text-success-text" : "text-warning-text")}>{initialUser.verified ? "Email verified" : "Email not verified"}</p>
                    <p className={layout.supporting}>{initialUser.verified ? "Your email address is confirmed." : "Your email address has not been confirmed."}</p>
                  </div>
                </div>
                {initialUser.memberSince && <div className={layout.verificationRow + " " + layout.membership}>
                  <span className="grid w-12 place-items-center @min-[54rem]/profile:w-14"><CalendarDays aria-hidden="true" className="size-5 text-primary" /></span>
                  <div className="min-w-0">
                    <p className={layout.supporting}>Member since</p>
                    <p className="text-sm leading-relaxed font-medium wrap-anywhere text-foreground">{initialUser.memberSince}</p>
                  </div>
                </div>}
              </section>
            </ScrollReveal>
          </div>

          <div className={layout.stack}>
            <ScrollReveal preset="card" delay={0.12} rootMargin="0px" revealOnFocus className="min-w-0">
              <section aria-labelledby="personal-info-heading" data-testid="personal-information" className={layout.card + " " + layout.sectionGap}>
                <div className="space-y-2">
                  <h2 id="personal-info-heading" className={layout.heading}>Personal information</h2>
                  <p className={layout.body}>Manage the name shown across your account.</p>
                </div>
                <form noValidate onSubmit={saveName} aria-busy={saving === "profile" || undefined} className={"grid min-w-0 " + layout.sectionGap}>
                  <div className={layout.field}>
                    <label htmlFor="profileName" className={layout.label}>Full name</label>
                    <input id="profileName" name="name" autoComplete="name" maxLength={80} required value={name} disabled={busy} aria-invalid={Boolean(nameError)}
                      aria-describedby={nameError ? "profileNameError" : undefined} onChange={(event) => { setName(event.target.value); setNameError(""); }} className={fieldClass} />
                    {nameError && <p id="profileNameError" role="alert" className="text-sm text-error-text">{nameError}</p>}
                  </div>
                  <div className={layout.field}>
                    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
                      <label htmlFor="profileEmail" className={layout.label}>Email address</label>
                      <span className={layout.supporting}>Read only</span>
                    </div>
                    <textarea id="profileEmail" name="email" autoComplete="email" value={email} readOnly rows={1} aria-describedby="profileEmailHelp"
                      className={layout.inputSize + " w-full min-w-0 resize-none rounded-xl bg-background px-3.5 py-3 text-sm leading-6 wrap-anywhere text-foreground [field-sizing:content] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-active"} />
                    <p id="profileEmailHelp" className={layout.supporting}>Email changes require a separate verification process.</p>
                  </div>
                  <div className={layout.footer}><Button type="submit" disabled={busy} className={layout.action}>{saving === "profile" ? "Saving Name…" : "Save Name"}</Button></div>
                </form>
              </section>
            </ScrollReveal>
            <ScrollReveal preset="card" delay={0.24} rootMargin="0px" revealOnFocus className="min-w-0">
              <section aria-labelledby="security-heading" data-testid="password-security" className={layout.card + " " + layout.splitHeader}>
                <div className={layout.headerRow}>
                  <div className={layout.verificationRow}>
                    <span className={layout.securityIcon + " bg-secondary-surface text-primary"}><LockKeyhole aria-hidden="true" className="size-5" /></span>
                    <div className="min-w-0 space-y-2">
                      <h2 id="security-heading" className={layout.heading}>Password &amp; security</h2>
                      <p className={layout.body}>Manage your account password.</p>
                    </div>
                  </div>
                  <Button variant="outline" disabled={busy} aria-haspopup="dialog" className={layout.headerAction}
                    onClick={(event) => {
                      if (savingRef.current) return;
                      event.currentTarget.focus({ preventScroll: true });
                      setPasswordOpen(true);
                    }}>Change Password</Button>
                </div>
              </section>
            </ScrollReveal>

            <ScrollReveal preset="card" delay={0.24} rootMargin="0px" revealOnFocus className="min-w-0">
              <section aria-labelledby="delete-account-heading" data-testid="delete-account" className={layout.card + " " + layout.splitHeader}>
                <div className={layout.headerRow}>
                  <div className="min-w-0 space-y-2">
                    <h2 id="delete-account-heading" className={layout.heading}>Delete account</h2>
                    <p className={layout.body}>Permanently delete your account and its data. This can’t be undone.</p>
                  </div>
                  <Button variant="outline" disabled={busy} onClick={() => { setDeleteText(""); setConfirmDelete(true); }} className={layout.headerAction + " border-primary!"}>Delete Account</Button>
                </div>
              </section>
            </ScrollReveal>
          </div>
        </div>
      </div>}
    </div>


    {cropFile && <ProfilePictureCropModal file={cropFile} onClose={() => setCropFile(null)} onSave={savePhoto} />}

    <Modal presentation="editorial" open={passwordOpen} onClose={closePassword} action="update" busy={passwordBusy}
      title="Change your password." description="Keep your Abii account secure."
      footer={<>
        <button type="button" disabled={passwordDisabled} onClick={closePassword} className={modalCancelClass}>Cancel</button>
        <button type="submit" form="profile-password-form" disabled={passwordDisabled} className={modalPrimaryClass}>
          <ModalButtonContent loading={passwordBusy} label="Change Password" loadingLabel="Changing Password…" />
        </button>
      </>}>
      <form id="profile-password-form" onSubmit={changePassword} aria-busy={passwordBusy || undefined}
        aria-describedby={"profile-password-guidance" + (passwordError ? " profile-password-error" : "")}
        className="grid min-w-0 gap-5 sm:gap-6" onChange={() => { if (passwordError) setPasswordError(""); }}>
        <div key={passwordReset} className="grid min-w-0 gap-5 sm:gap-6">
          <PasswordField id="currentPassword" label="Current password" autoComplete="current-password" value={currentPassword} disabled={passwordDisabled} onChange={(event) => setCurrentPassword(event.target.value)} />
          <PasswordField id="newPassword" label="New password" autoComplete="new-password" minLength={8} maxLength={128} value={newPassword} disabled={passwordDisabled} onChange={(event) => setNewPassword(event.target.value)} help="Use at least 8 characters." />
          <PasswordField id="confirmPassword" label="Confirm new password" autoComplete="new-password" minLength={8} maxLength={128} value={confirmPassword} disabled={passwordDisabled} onChange={(event) => setConfirmPassword(event.target.value)} />
        </div>
        <p id="profile-password-guidance" className={layout.body}>You’ll need to sign in again after successfully changing your password.</p>
        {passwordError && <p id="profile-password-error" role="alert" className="rounded-xl bg-error-bg px-3 py-2 text-sm text-error-text">{passwordError}</p>}
      </form>
    </Modal>

    <Modal presentation="editorial" open={confirmRemovePhoto} onClose={() => { if (!saving) setConfirmRemovePhoto(false); }} action="delete" alert busy={saving === "photo"} title="Remove Profile Photo?" description="Your saved photo will be removed from your account." footer={<><button type="button" disabled={saving === "photo"} onClick={() => setConfirmRemovePhoto(false)} className={modalCancelClass}>Cancel</button><button type="button" disabled={saving === "photo"} onClick={() => { void removePhoto().then((removed) => { if (removed) setConfirmRemovePhoto(false); }); }} className={modalDangerClass}><ModalButtonContent loading={saving === "photo"} label="Remove Photo" loadingLabel="Removing Photo…" /></button></>}>
      <p className="text-sm leading-6 text-muted">Your initials will appear in place of the profile photo. This won’t change your name or other account details.</p>
    </Modal>

    <Modal presentation="editorial" open={confirmDelete} onClose={() => { if (!saving) setConfirmDelete(false); }} action="delete" alert busy={saving === "account"} title="Delete your account?" description="This permanently removes your Abii account and associated data." footer={<><button type="button" disabled={saving === "account"} onClick={() => setConfirmDelete(false)} className={modalCancelClass}>Cancel</button><button type="button" disabled={saving === "account" || deleteText !== "DELETE"} onClick={() => void deleteAccount()} className={modalDangerClass}><ModalButtonContent loading={saving === "account"} label="Delete Account" loadingLabel="Deleting Account…" /></button></>}>
      <p className="text-sm leading-6 text-muted">Your account, settings, profile, study materials, review history, quiz sessions, badge awards, notifications, and saved announcements will be permanently deleted. You will be signed out. This action cannot be undone.</p>
      <label htmlFor="deleteAccountConfirm" className="mt-4 block text-sm font-semibold text-foreground">Type DELETE to confirm</label>
      <input id="deleteAccountConfirm" name="confirmation" value={deleteText} onChange={(event) => setDeleteText(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-secondary-surface" placeholder="DELETE" autoComplete="off" />
    </Modal>
  </div>;
}
