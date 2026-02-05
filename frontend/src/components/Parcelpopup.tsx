import type { OwnerInfo } from "../Types";
import DecarbonationReportButton from "./DecarbonationReportButton";


interface ParcelPopupProps {
  parcelProps: any;
  owner: OwnerInfo | null;
  ownerLoading: boolean;
  ownerError: string | null;
}

/**
 * Popup affiché lors du clic sur une parcelle.
 *
 * Contenu:
 * - Informations cadastrales de la parcelle (propriétés issues du GeoJSON /parcelles)
 * - Informations propriétaire via MAJIC (endpoint backend: GET /majic/owner?idu=...&enrich=true)
 * - Si disponible, enrichissement entreprise via API SIREN (INSEE) ou API alternative (bonus)
 *
 * Notes métier:
 * - MAJIC exposé publiquement ne couvre que les propriétaires personnes morales (avec SIREN).
 * - Les propriétaires personnes physiques ne sont pas affichables (protection des données / RGPD).
 */
export default function ParcelPopup({
  parcelProps,
  owner,
  ownerLoading,
  ownerError,
}: ParcelPopupProps) {
  return (
    <div style={{ minWidth: 300, fontFamily: "system-ui", fontSize: 13 }}>
      {/* Bloc: Informations parcelle (données cadastrales) */}
      <div
        style={{
          marginBottom: 12,
          padding: 8,
          background: "#f5f5f5",
          borderRadius: 4,
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 6, color: "#333" }}>
          📍 Parcelle Cadastrale
        </div>
        <div style={{ fontSize: 12 }}>
          <div>
            <b>IDU:</b> {parcelProps.idu}
          </div>
          <div>
            <b>Commune:</b> {parcelProps.nom_com}
          </div>
          <div>
            <b>Section:</b> {parcelProps.section}
          </div>
          <div>
            <b>Numéro:</b> {parcelProps.numero}
          </div>
          <div>
            <b>Contenance:</b> {parcelProps.contenance} m²
          </div>
        </div>
      </div>

      {/* Bloc: Propriétaire (MAJIC + enrichissement SIREN) */}
      <div
        style={{
          padding: 8,
          background: "#fff",
          border: "1px solid #e0e0e0",
          borderRadius: 4,
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 8, color: "#333" }}>
          👤 Propriétaire (MAJIC)
        </div>

        {/* Etat: chargement requête /majic/owner */}
        {ownerLoading && (
          <div style={{ padding: 8, textAlign: "center", color: "#666" }}>
            ⏳ Chargement...
          </div>
        )}

        {/* Etat: erreur technique (réseau, HTTP error, etc.) */}
        {!ownerLoading && ownerError && (
          <div
            style={{
              padding: 10,
              background: "#ffebee",
              border: "1px solid #f44336",
              borderRadius: 4,
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 6, color: "#c62828" }}>
              ⚠️ Erreur
            </div>
            <div style={{ fontSize: 11, color: "#b71c1c" }}>
              Propriétaire non trouvé dans la base MAJIC personnes morales.
              <br />
              <small>(Probablement propriétaire personne physique)</small>
            </div>
          </div>
        )}

        {/* Etat: propriétaire personne physique (aucun SIREN disponible) */}
        {!ownerLoading && !ownerError && owner && !owner.siren && (
          <div
            style={{
              padding: 10,
              background: "#fff8e1",
              border: "1px solid #ffc107",
              borderRadius: 4,
            }}
          >
            <div
              style={{
                fontWeight: 600,
                marginBottom: 6,
                color: "#f57c00",
              }}
            >
              ℹ️ Propriétaire Personne Physique
            </div>
            <div style={{ fontSize: 11, color: "#856404" }}>
              Les données des propriétaires personnes physiques ne sont pas
              disponibles publiquement pour des raisons de protection de la vie
              privée (RGPD).
              <br />
              <br />
              <b>Note :</b> L'API MAJIC ne contient que les propriétaires
              personnes morales (entreprises avec SIREN), représentant environ
              5-15% des parcelles.
            </div>
          </div>
        )}

        {/* Etat: personne morale (SIREN trouvé) mais enrichissement non dispo */}
        {!ownerLoading && !ownerError && owner && owner.siren && !owner.sirenData && (
          <div style={{ fontSize: 12 }}>
            <div>
              <b>SIREN:</b> {owner.siren}
            </div>
            {owner.denomination && (
              <div>
                <b>Dénomination:</b> {owner.denomination}
              </div>
            )}
            <div style={{ fontSize: 10, color: "#666", marginTop: 6 }}>
              📡 Source: {owner.source}
            </div>
            <div
              style={{
                marginTop: 8,
                padding: 6,
                background: "#fff3cd",
                borderRadius: 4,
                fontSize: 11,
                color: "#856404",
              }}
            >
              ℹ️ Données SIREN enrichies non disponibles
            </div>
          </div>
        )}

        {/* Etat: personne morale + enrichissement SIREN (bonus) */}
        {!ownerLoading && !ownerError && owner && owner.siren && owner.sirenData && (
          <div style={{ fontSize: 12 }}>
            {/* Sous-bloc: Données MAJIC (source Opendatasoft / MAJIC personnes morales) */}
            <div
              style={{
                marginBottom: 12,
                padding: 8,
                background: "#f5f5f5",
                borderRadius: 4,
              }}
            >
              <div style={{ fontWeight: 600, color: "#333", marginBottom: 4 }}>
                📄 Données MAJIC
              </div>
              <div>
                <b>SIREN:</b> {owner.siren}
              </div>
              {owner.denomination && (
                <div>
                  <b>Dénomination:</b> {owner.denomination}
                </div>
              )}
            </div>

            {/* Sous-bloc: Données enrichies via API SIREN (INSEE) / API alternative */}
            <div
              style={{
                marginTop: 12,
                padding: 10,
                background: "#e8f5e9",
                borderRadius: 6,
                border: "1px solid #4caf50",
              }}
            >
              <div
                style={{
                  color: "#2e7d32",
                  fontWeight: 600,
                  marginBottom: 8,
                  fontSize: 13,
                }}
              >
                🎁 Données enrichies API SIREN
              </div>

              <div style={{ marginBottom: 10 }}>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>
                  {owner.sirenData.denomination}
                </div>
                {owner.sirenData.sigle && (
                  <div style={{ fontSize: 11, color: "#666" }}>
                    Sigle: {owner.sirenData.sigle}
                  </div>
                )}
              </div>

              {owner.sirenData.etatAdministratifUniteLegale && (
                <div
                  style={{
                    display: "inline-block",
                    padding: "4px 10px",
                    borderRadius: 12,
                    background:
                      owner.sirenData.etatAdministratifUniteLegale === "A"
                        ? "#4caf50"
                        : "#f44336",
                    color: "white",
                    fontWeight: 600,
                    fontSize: 11,
                    marginBottom: 10,
                  }}
                >
                  {owner.sirenData.etatAdministratifUniteLegale === "A"
                    ? "✅ Actif"
                    : "❌ Cessé"}
                </div>
              )}

              <div style={{ display: "grid", gap: 8, marginBottom: 10 }}>
                {owner.sirenData.libelleNatureJuridique && (
                  <div
                    style={{
                      padding: 8,
                      background: "white",
                      borderRadius: 4,
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: "#666", marginBottom: 2 }}
                    >
                      Forme juridique
                    </div>
                    <div style={{ fontWeight: 500 }}>
                      {owner.sirenData.libelleNatureJuridique}
                    </div>
                    <div style={{ fontSize: 10, color: "#999" }}>
                      Code: {owner.sirenData.categorieJuridiqueUniteLegale}
                    </div>
                  </div>
                )}

                {owner.sirenData.activitePrincipaleUniteLegale && (
                  <div
                    style={{
                      padding: 8,
                      background: "white",
                      borderRadius: 4,
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: "#666", marginBottom: 2 }}
                    >
                      Activité principale (NAF)
                    </div>
                    <div style={{ fontWeight: 500 }}>
                      {owner.sirenData.activitePrincipaleUniteLegale}
                    </div>
                    {owner.sirenData.libelleActivitePrincipale && (
                      <div style={{ fontSize: 10, color: "#666", marginTop: 2 }}>
                        {owner.sirenData.libelleActivitePrincipale}
                      </div>
                    )}
                  </div>
                )}

                {owner.sirenData.dateCreationUniteLegale && (
                  <div
                    style={{
                      padding: 8,
                      background: "white",
                      borderRadius: 4,
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: "#666", marginBottom: 2 }}
                    >
                      Date de création
                    </div>
                    <div style={{ fontWeight: 500 }}>
                      📅{" "}
                      {new Date(
                        owner.sirenData.dateCreationUniteLegale
                      ).toLocaleDateString("fr-FR")}
                    </div>
                  </div>
                )}

                {owner.sirenData.trancheEffectifsUniteLegale && (
                  <div
                    style={{
                      padding: 8,
                      background: "white",
                      borderRadius: 4,
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: "#666", marginBottom: 2 }}
                    >
                      Effectifs
                    </div>
                    <div style={{ fontWeight: 500 }}>
                      👥 {owner.sirenData.trancheEffectifsUniteLegale}
                    </div>
                  </div>
                )}

                {owner.sirenData.categorieEntreprise && (
                  <div
                    style={{
                      padding: 8,
                      background: "white",
                      borderRadius: 4,
                      border: "1px solid #e0e0e0",
                    }}
                  >
                    <div
                      style={{ fontSize: 10, color: "#666", marginBottom: 2 }}
                    >
                      Catégorie
                    </div>
                    <div style={{ fontWeight: 500 }}>
                      🏢 {owner.sirenData.categorieEntreprise}
                    </div>
                  </div>
                )}

                {owner.sirenData.economieSocialeSolidaireUniteLegale === "O" && (
                  <div
                    style={{
                      padding: 8,
                      background: "#fff3e0",
                      borderRadius: 4,
                      border: "1px solid #ff9800",
                    }}
                  >
                    <div style={{ fontWeight: 500, color: "#e65100" }}>
                      🤝 Économie Sociale et Solidaire
                    </div>
                  </div>
                )}

                {owner.sirenData.caractereEmployeurUniteLegale && (
                  <div
                    style={{
                      padding: 6,
                      background: "white",
                      borderRadius: 4,
                      border: "1px solid #e0e0e0",
                      fontSize: 11,
                    }}
                  >
                    {owner.sirenData.caractereEmployeurUniteLegale === "O"
                      ? "✅ Employeur"
                      : "❌ Non employeur"}
                  </div>
                )}
              </div>

              {owner.sirenData.siegeInfo && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 8,
                    background: "white",
                    borderRadius: 4,
                    border: "1px solid #e0e0e0",
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 11 }}>
                    🏢 Établissement siège
                  </div>
                  {owner.sirenData.siegeInfo.enseigne && (
                    <div style={{ marginBottom: 4 }}>
                      <span style={{ fontSize: 10, color: "#666" }}>
                        Enseigne:{" "}
                      </span>
                      <span style={{ fontWeight: 500 }}>
                        {owner.sirenData.siegeInfo.enseigne}
                      </span>
                    </div>
                  )}
                  <div style={{ fontSize: 10, color: "#666" }}>
                    SIRET: {owner.sirenData.siegeInfo.siret}
                  </div>
                  {owner.sirenData.siegeInfo.dateCreationEtablissement && (
                    <div style={{ fontSize: 10, color: "#666" }}>
                      Créé le:{" "}
                      {new Date(
                        owner.sirenData.siegeInfo.dateCreationEtablissement
                      ).toLocaleDateString("fr-FR")}
                    </div>
                  )}
                </div>
              )}

              {owner.sirenData.adresse && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 8,
                    background: "white",
                    borderRadius: 4,
                    border: "1px solid #e0e0e0",
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 11 }}>
                    📍 Adresse du siège social
                  </div>
                  <div style={{ fontSize: 11, lineHeight: 1.5, color: "#555" }}>
                    {owner.sirenData.adresse.numeroVoie &&
                      `${owner.sirenData.adresse.numeroVoie} `}
                    {owner.sirenData.adresse.indiceRepetitionVoie &&
                      `${owner.sirenData.adresse.indiceRepetitionVoie} `}
                    {owner.sirenData.adresse.typeVoie &&
                      `${owner.sirenData.adresse.typeVoie} `}
                    {owner.sirenData.adresse.libelleVoie}
                    {owner.sirenData.adresse.complementAdresse && (
                      <>
                        <br />
                        {owner.sirenData.adresse.complementAdresse}
                      </>
                    )}
                    <br />
                    {owner.sirenData.adresse.codePostal}{" "}
                    {owner.sirenData.adresse.libelleCommune}
                    {owner.sirenData.adresse.distributionSpeciale && (
                      <>
                        <br />
                        {owner.sirenData.adresse.distributionSpeciale}
                      </>
                    )}
                  </div>
                </div>
              )}

              <div
                style={{
                  fontSize: 10,
                  color: "#666",
                  marginTop: 10,
                  paddingTop: 8,
                  borderTop: "1px solid #c8e6c9",
                }}
              >
                📡 Source: {owner.sirenData.source}
              </div>
            </div>
            {/* NOUVEAU : Bouton de génération de rapport IA */}
            <DecarbonationReportButton parcelProps={parcelProps} owner={owner} />
          </div>
        )}
      </div>
    </div>
  );
}
