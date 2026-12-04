function LocationServicesConsent({ id, checked, onChange, required = false }) {
  return (
    <fieldset className="location-services-consent">
      <legend>Confidentialité des adresses et de la carte</legend>
      <p>
        Pour suggérer les adresses, le texte saisi est envoyé à Photon (Komoot).
        Les coordonnées de départ et d’arrivée sont envoyées à OSRM pour calculer
        l’itinéraire. OpenStreetMap reçoit les demandes d’affichage de la carte
        et la zone consultée. Ces services reçoivent aussi des données techniques
        comme votre adresse IP.
      </p>
      <label htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          required={required}
          onChange={onChange}
        />
        J’autorise ces transferts pour utiliser la recherche d’adresses et la carte.
      </label>
    </fieldset>
  );
}

export default LocationServicesConsent;
