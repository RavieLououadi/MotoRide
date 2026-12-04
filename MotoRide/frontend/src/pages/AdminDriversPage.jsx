
import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { API_BASE_URL } from "../services/api";

function AdminDriversPage() {
  const { token } = useAuth();

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(
    token ? "" : "Vous devez être connecté."
  );
  const [search, setSearch] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDrivers() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/admin/drivers`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Erreur de récupération.");
        }

        setDrivers(data.drivers || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (token) {
      fetchDrivers();
    }

    return () => controller.abort();
  }, [token]);

  const filteredDrivers = drivers.filter((driver) => {
    const searchText = search.toLowerCase();

    return (
      `${driver.nom} ${driver.prenom}`.toLowerCase().includes(searchText) ||
      driver.email?.toLowerCase().includes(searchText) ||
      driver.numero_permis?.toLowerCase().includes(searchText) ||
      driver.disponibilite?.toLowerCase().includes(searchText)
    );
  });

  return (
    <main className="admin-drivers-page">
      <header>
        <h1>Gestion des conducteurs</h1>
        <p>
          Consultez les profils et les disponibilités des conducteurs MotoRide.
        </p>
      </header>

      <section>
        <h2>Liste des conducteurs</h2>

        <p>
          Nombre total : <strong>{drivers.length}</strong>
        </p>

        <input
          type="text"
          placeholder="Rechercher un conducteur..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        {error && <p role="alert">{error}</p>}

        {loading ? (
          <p>Chargement des conducteurs...</p>
        ) : filteredDrivers.length === 0 ? (
          <p>Aucun conducteur trouvé.</p>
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
                  <th>Numéro de permis</th>
                  <th>Disponibilité</th>
                  <th>Compte</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.map((driver) => (
                  <tr key={driver.id_utilisateur}>
                    <td>{driver.id_utilisateur}</td>
                    <td>{driver.nom}</td>
                    <td>{driver.prenom}</td>
                    <td>{driver.email}</td>
                    <td>{driver.telephone || "Non renseigné"}</td>
                    <td>{driver.numero_permis || "Non renseigné"}</td>
                    <td>{driver.disponibilite || "Non renseignée"}</td>
                    <td>
                      {Number(driver.actif) === 1 ? "Actif" : "Désactivé"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDriversPage;
