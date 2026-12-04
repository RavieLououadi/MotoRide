import { useEffect, useRef, useState } from "react";
import ProfileAvatar from "./ProfileAvatar";
import ConfirmDialog from "./ConfirmDialog";
import {
  removeProfilePhoto,
  uploadProfilePhoto
} from "../services/userService";

const MAX_PHOTO_SIZE = 4 * 1024 * 1024;
const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function ProfilePhotoEditor({ user, token, updateUser, roleLabel }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [removeConfirmed, setRemoveConfirmed] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setError("");
    setSuccess("");

    if (!file) {
      return;
    }

    if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
      setSelectedFile(null);
      setPreviewUrl("");
      setError("Choisissez une image JPG, PNG ou WebP.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setSelectedFile(null);
      setPreviewUrl("");
      setError("Votre photo doit faire 4 Mo maximum.");
      event.target.value = "";
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    setSelectedFile(file);
  };

  const handleSave = async () => {
    if (!selectedFile) {
      return;
    }

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const result = await uploadProfilePhoto(selectedFile, token);
      updateUser(result.user);
      setSelectedFile(null);
      setPreviewUrl("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setSuccess("Votre photo de profil a été mise à jour.");
    } catch (uploadError) {
      setError(uploadError.message || "Impossible d'enregistrer la photo.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const result = await removeProfilePhoto(token);
      updateUser(result.user);
      setSelectedFile(null);
      setPreviewUrl("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setSuccess("Votre photo a été retirée.");
    } catch (removeError) {
      setError(removeError.message || "Impossible de retirer la photo.");
    } finally {
      setSaving(false);
      setRemoveConfirmed(false);
    }
  };

  const previewUser = previewUrl
    ? { ...user, photo_profil: previewUrl }
    : user;
  const displayName = [user?.prenom, user?.nom].filter(Boolean).join(" ");

  return (
    <section className="profile-identity-card" aria-label="Photo de profil">
      <div className="profile-identity-card__light" aria-hidden="true" />
      <ProfileAvatar
        user={previewUser}
        size="large"
        className="profile-identity-card__avatar"
      />

      <div className="profile-identity-card__copy">
        <p className="profile-identity-card__eyebrow">VOTRE ESPACE, VOTRE STYLE</p>
        <h2>{displayName || "Votre profil MotoRide"}</h2>
        <p>
          {roleLabel} · Ajoutez une photo pour personnaliser votre profil.
        </p>
      </div>

      <div className="profile-photo-editor__actions">
        <input
          ref={fileInputRef}
          className="visually-hidden"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          aria-label="Choisir une photo de profil"
        />
        <button
          className="profile-photo-button profile-photo-button--primary"
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={saving}
        >
          {user?.photo_profil ? "Changer la photo" : "Choisir ma photo"}
        </button>
        {selectedFile && (
          <>
            <button
              className="profile-photo-button profile-photo-button--secondary"
              type="button"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button
              className="profile-photo-editor__cancel"
              type="button"
              onClick={() => {
                setSelectedFile(null);
                setPreviewUrl("");
                setError("");
                if (fileInputRef.current) {
                  fileInputRef.current.value = "";
                }
              }}
              disabled={saving}
            >
              Annuler
            </button>
          </>
        )}
        {!selectedFile && user?.photo_profil && (
          <button
            className="profile-photo-editor__remove"
            type="button"
            onClick={() => setRemoveConfirmed(true)}
            disabled={saving}
          >
            {saving ? "Mise à jour…" : "Retirer"}
          </button>
        )}
        <span className="profile-photo-editor__hint">JPG, PNG ou WebP · 4 Mo max.</span>
      </div>

      {error && <p className="profile-photo-editor__message is-error" role="alert">{error}</p>}
      {success && <p className="profile-photo-editor__message is-success" role="status">{success}</p>}
      <ConfirmDialog
        open={removeConfirmed}
        title="Retirer la photo de profil ?"
        description="La photo actuelle sera supprimée. Vous pourrez en ajouter une nouvelle ensuite."
        confirmLabel="Retirer la photo"
        danger
        processing={saving}
        onCancel={() => setRemoveConfirmed(false)}
        onConfirm={handleRemove}
      />
    </section>
  );
}

export default ProfilePhotoEditor;
