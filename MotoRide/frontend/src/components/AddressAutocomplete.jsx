
import { useEffect, useState } from "react";
import { canSearchAddress } from "../services/locationServices";

function AddressAutocomplete({
  id,
  label,
  placeholder,
  enabled,
  onSelect
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canSearchAddress(enabled, query)) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const url =
          `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&lang=fr`;

        const response = await fetch(url, {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Erreur lors de la recherche.");
        }

        const data = await response.json();

        setSuggestions(data.features || []);

      } catch (err) {
        if (err.name !== "AbortError") {
          setError("Impossible de rechercher les adresses.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, query]);

  // Sélectionner une adresse
  const handleSelect = (feature) => {
    if (!enabled) {
      return;
    }

    const properties = feature.properties;
    const coordinates = feature.geometry.coordinates;

    const adresse = [
      properties.housenumber,
      properties.street || properties.name,
      properties.postcode,
      properties.city,
      properties.country
    ]
      .filter(Boolean)
      .join(", ");

    const position = {
      adresse,
      longitude: coordinates[0],
      latitude: coordinates[1]
    };

    setQuery(adresse);
    setSuggestions([]);
    onSelect(position);
  };

  return (
    <div className="address-autocomplete">

      <label htmlFor={id}>{label}</label>

      <input
        id={id}
        type="text"
        value={query}
        placeholder={placeholder}
        onChange={(e) => {
          const nextQuery = e.target.value;
          setQuery(nextQuery);
          setSuggestions([]);
          setError("");
          if (nextQuery.trim().length < 3) {
            setLoading(false);
          }
          onSelect(null);
        }}
      />

      {loading && (
        <p>Recherche des adresses...</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      {enabled && suggestions.length > 0 && (
        <ul>
          {suggestions.map((feature, index) => (
            <li key={`${feature.properties.osm_type}-${feature.properties.osm_id}-${index}`}>
              <button
                type="button"
                onClick={() => handleSelect(feature)}
              >
                {[
                  feature.properties.name,
                  feature.properties.street,
                  feature.properties.city,
                  feature.properties.country
                ]
                  .filter(Boolean)
                  .join(", ")}
              </button>
            </li>
          ))}
        </ul>
      )}

    </div>
  );
}

export default AddressAutocomplete;
