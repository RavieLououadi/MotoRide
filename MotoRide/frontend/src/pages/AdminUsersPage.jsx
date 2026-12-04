
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { API_BASE_URL } from "../services/api";
import ConfirmDialog from "../components/ConfirmDialog";

function AdminUsersPage() {
  const { token } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté."
  );
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [userToUpdate, setUserToUpdate] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/users`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Erreur de récupération.");
      }

      setError("");
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchUsers();
    }
  }, [fetchUsers, token]);

  async function handleStatusChange(user) {
    const newStatus = Number(user.actif) !== 1;

    try {
      setUpdatingId(user.id_utilisateur);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/admin/users/${user.id_utilisateur}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            actif: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Impossible de modifier le compte.");
      }

      await fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
      setUserToUpdate(null);
    }
  }

  const filteredUsers = users.filter((user) => {
    const searchText = search.toLowerCase();

    return (
      `${user.nom} ${user.prenom}`.toLowerCase().includes(searchText) ||
      user.email?.toLowerCase().includes(searchText) ||
      user.role?.toLowerCase().includes(searchText)
    );
  });

  return (
    <main className="admin-users-page">
      <header>
        <h1>Gestion des utilisateurs</h1>
        <p>Consultez et gérez les comptes de MotoRide.</p>
      </header>

      <section>
        <h2>Liste des utilisateurs</h2>

        <p>
          Nombre total : <strong>{users.length}</strong>
        </p>

        <input
          type="text"
          placeholder="Rechercher un nom, un email ou un rôle..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {error && <p role="alert">{error}</p>}

        {loading ? (
          <p>Chargement des utilisateurs...</p>
        ) : filteredUsers.length === 0 ? (
          <p>Aucun utilisateur trouvé.</p>
        ) : (
          <div className="admin-table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nom</th>
                  <th>Prénom</th>
                  <th>Email</th>
                  <th>Téléphone</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => {
                  const isActive = Number(user.actif) === 1;

                  return (
                    <tr key={user.id_utilisateur}>
                      <td>{user.id_utilisateur}</td>
                      <td>{user.nom}</td>
                      <td>{user.prenom}</td>
                      <td>{user.email}</td>
                      <td>{user.telephone || "Non renseigné"}</td>
                      <td>{user.role}</td>
                      <td>{isActive ? "Actif" : "Désactivé"}</td>
                      <td>
                        {user.role === "ADMIN" ? (
                          <span>Administrateur</span>
                        ) : (
                          <button
                            type="button"
                            disabled={updatingId === user.id_utilisateur}
                            onClick={() => setUserToUpdate(user)}
                          >
                            {updatingId === user.id_utilisateur
                              ? "Modification..."
                              : isActive
                                ? "Désactiver"
                                : "Activer"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {userToUpdate && (
        <ConfirmDialog
          open
          title={`${Number(userToUpdate.actif) === 1 ? "Désactiver" : "Activer"} ce compte ?`}
          description={`Le compte de ${userToUpdate.prenom} ${userToUpdate.nom} sera ${Number(userToUpdate.actif) === 1 ? "désactivé" : "activé"}.`}
          confirmLabel={Number(userToUpdate.actif) === 1 ? "Désactiver" : "Activer"}
          danger={Number(userToUpdate.actif) === 1}
          processing={updatingId === userToUpdate.id_utilisateur}
          onCancel={() => setUserToUpdate(null)}
          onConfirm={() => handleStatusChange(userToUpdate)}
        />
      )}
    </main>
  );
}

export default AdminUsersPage;
