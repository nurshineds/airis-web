import { useState } from "react";
import "./AIActionRecommendation.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const formatDate = (value) => new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
}).format(value ? new Date(value) : new Date());

export default function AIActionRecommendation() {
    const [recommendation, setRecommendation] = useState("");
    const [generatedAt, setGeneratedAt] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const generateRecommendation = async () => {
        setIsLoading(true);
        setError("");

        try {
            const sensorResponse = await fetch(
                `${API_BASE_URL}/api/sensor/get-current-data`
            );
            const sensorPayload = await sensorResponse.json();

            if (!sensorResponse.ok || !sensorPayload.success || !sensorPayload.data) {
                throw new Error(sensorPayload.message || "Gagal mengambil data sensor terkini.");
            }

            const sensor = sensorPayload.data;
            const airQualityResponse = await fetch(
                `${API_BASE_URL}/api/generate/air-quality`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        suhu: sensor.suhu,
                        kelembaban: sensor.kelembaban,
                        co2: sensor.co2,
                        asap: sensor.asap,
                        co: sensor.co,
                        debuHalus: sensor.debuHalus,
                    }),
                }
            );
            const airQualityPayload = await airQualityResponse.json();

            if (!airQualityResponse.ok || !airQualityPayload.success) {
                throw new Error(
                    airQualityPayload.message || "Gagal membuat rekomendasi tindakan AI."
                );
            }

            setRecommendation(
                airQualityPayload.data?.result || airQualityPayload.message
            );
            setGeneratedAt(sensor.time || new Date().toISOString());
        } catch (requestError) {
            setError(
                requestError.message || "Gagal membuat rekomendasi tindakan AI."
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <section className="ai-action-recommendation">
            <div className="container">
                <div className="ai-action-header">
                    <div>
                        <h2>Rekomendasi Tindakan AI</h2>
                        <p>
                            Hasilkan analisis otomatis berdasarkan data sensor udara
                            saat ini untuk menentukan tindakan preventif yang tepat.
                        </p>
                    </div>

                    <button
                        className="generate-ai-button"
                        type="button"
                        onClick={generateRecommendation}
                        disabled={isLoading}
                    >
                        <span className="ai-button-icon">✦</span>
                        {isLoading ? "Membuat Rekomendasi..." : "Generate Rekomendasi AI"}
                    </button>
                </div>

                {error && (
                    <p className="ai-action-error" role="alert">{error}</p>
                )}

                {recommendation && (
                    <div className="ai-response-card" aria-live="polite">
                        <div className="ai-response-header">
                            <span className="ai-response-icon">✦</span>
                            <span>Respons AI ({formatDate(generatedAt)}):</span>
                        </div>

                        <p className="ai-recommendation-text">{recommendation}</p>
                    </div>
                )}
            </div>
        </section>
    );
}

