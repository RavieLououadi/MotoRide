import { getProfilePhotoUrl } from "../services/api";

function getInitials(user) {
  const initials = [user?.prenom, user?.nom]
    .filter(Boolean)
    .map((value) => value.trim().charAt(0).toUpperCase())
    .join("");

  return initials || "MR";
}

function ProfileAvatar({ user, size = "default", className = "" }) {
  const photoUrl = getProfilePhotoUrl(user?.photo_profil);

  return (
    <span className={`profile-avatar profile-avatar--${size} ${className}`.trim()}>
      {photoUrl ? (
        <img src={photoUrl} alt="" />
      ) : (
        <span aria-hidden="true">{getInitials(user)}</span>
      )}
    </span>
  );
}

export default ProfileAvatar;
