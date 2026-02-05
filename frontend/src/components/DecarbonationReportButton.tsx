import { useState } from 'react';
import { apiUrl } from '../config/api';
import type { OwnerInfo } from '../Types';

interface DecarbonationReportButtonProps {
  parcelProps: any;
  owner: OwnerInfo;
}

export default function DecarbonationReportButton({
  parcelProps,
  owner,
}: DecarbonationReportButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateReport = async () => {
    setLoading(true);
    setError(null);

    // STEP 1: Log everything first
    console.log('=== STEP 1: CHECKING DATA ===');
    console.log('parcelProps:', parcelProps);
    console.log('parcelProps type:', typeof parcelProps);
    console.log('parcelProps is null?', parcelProps === null);
    console.log('parcelProps is undefined?', parcelProps === undefined);
    console.log('parcelProps keys:', parcelProps ? Object.keys(parcelProps) : 'NO KEYS');
    console.log('parcelProps.idu:', parcelProps?.idu);
    
    console.log('owner:', owner);
    console.log('owner type:', typeof owner);
    console.log('owner.siren:', owner?.siren);

    // STEP 2: Create request body
    const requestBody = {
      parcelData: parcelProps,
      ownerData: owner,
    };
    
    console.log('=== STEP 2: REQUEST BODY ===');
    console.log('requestBody:', requestBody);
    console.log('JSON.stringify(requestBody):', JSON.stringify(requestBody, null, 2));

    try {
      // STEP 3: Make the request
      console.log('=== STEP 3: SENDING REQUEST ===');
      const url = apiUrl('/reports/generate');
      console.log('URL:', url);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('=== STEP 4: RESPONSE ===');
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response text:', errorText);
        
        try {
          const errorData = JSON.parse(errorText);
          console.error('Error response JSON:', errorData);
          throw new Error(`Erreur HTTP ${response.status}: ${errorData.message || 'Unknown error'}`);
        } catch (parseError) {
          throw new Error(`Erreur HTTP ${response.status}: ${errorText}`);
        }
      }

      const blob = await response.blob();
      console.log('PDF blob size:', blob.size);
      
      const url2 = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url2;
      link.download = `rapport-decarbonation-${parcelProps?.idu || 'parcelle'}-${Date.now()}.pdf`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url2);

      console.log('=== SUCCESS ===');
    } catch (err: any) {
      console.error('=== ERROR ===');
      console.error('Error:', err);
      setError(err.message || 'Erreur lors de la génération du rapport');
    } finally {
      setLoading(false);
    }
  };

  // Don't show button if no SIREN data
  if (!owner || !owner.siren || !owner.sirenData) {
    return null;
  }

  return (
    <>
      <div style={{ marginTop: 16, paddingTop: 16, borderTop: '2px solid #e0e0e0' }}>
        <button
          onClick={handleGenerateReport}
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px 16px',
            background: loading ? '#95a5a6' : 'linear-gradient(135deg, #1abc9c 0%, #16a085 100%)',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            transition: 'all 0.3s ease',
            boxShadow: loading ? 'none' : '0 4px 12px rgba(26, 188, 156, 0.3)',
          }}
        >
          {loading ? (
            <>
              <span style={{
                display: 'inline-block',
                width: 16,
                height: 16,
                border: '2px solid white',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }} />
              Génération en cours...
            </>
          ) : (
            <>
              <span style={{ fontSize: 18 }}>🌱</span>
              Générer Rapport Décarbonation
            </>
          )}
        </button>

        {error && (
          <div style={{
            marginTop: 12,
            padding: 12,
            background: '#ffebee',
            border: '1px solid #f44336',
            borderRadius: 6,
            fontSize: 12,
            color: '#c62828',
          }}>
            ⚠️ {error}
          </div>
        )}

        {!loading && !error && (
          <div style={{
            marginTop: 12,
            padding: 10,
            background: '#e8f5e9',
            borderRadius: 6,
            fontSize: 11,
            color: '#2e7d32',
            lineHeight: 1.5,
          }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              ℹ️ À propos de ce rapport
            </div>
            <div>
              Analyse IA personnalisée pour optimiser l'empreinte carbone et les investissements énergétiques de cette parcelle.
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}