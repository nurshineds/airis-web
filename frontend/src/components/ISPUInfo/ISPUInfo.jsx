import { useEffect, useState } from "react";
import "./ISPUInfo.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const getItems = (payload) => {
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.data?.content)) return payload.data.content;
    if (Array.isArray(payload.content)) return payload.content;
    return [];
};

function IndicatorList({ title, items, loading }) {
    return (
        <div className="indicator-type-section">
            <h2 className="gas-parameter-title">{title}</h2>

            {loading ? (
                <p className="indicator-state">Memuat indikator...</p>
            ) : items.length ? (
                <div className="gas-parameter-list">
                    {items.map((item, index) => (
                        <div className="gas-parameter-item" key={item.idContent || item.id || index}>
                            <div className="gas-symbol">{item.symbol || item.kode || "•"}</div>
                            <div className="gas-name">{item.title || item.name || item.judul || item.content}</div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="indicator-state">Belum ada data indikator.</p>
            )}
        </div>
    );
}

export default function ISPUInfo() {
    const [mainIndicators, setMainIndicators] = useState([]);
    const [subIndicators, setSubIndicators] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const fetchIndicators = async () => {
            try {
                const fetchByType = async (type) => {
                    const response = await fetch(
                        `${API_BASE_URL}/api/content/get-content`,
                        {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            signal: controller.signal,
                            body: JSON.stringify({ type }),
                        }
                    );
                    const payload = await response.json();

                    if (!response.ok || !payload.success) {
                        throw new Error(payload.message || "Gagal memuat konten indikator.");
                    }

                    return getItems(payload);
                };

                const [main, sub] = await Promise.all([
                    fetchByType("mainIndicator"),
                    fetchByType("subIndicator"),
                ]);

                setMainIndicators(main);
                setSubIndicators(sub);
            } catch (requestError) {
                if (requestError.name !== "AbortError") {
                    setError(requestError.message || "Gagal memuat konten indikator.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        fetchIndicators();
        return () => controller.abort();
    }, []);

    return (
        <section className="ispu-info">
            <div className="container">
                <div className="ispu-info-content">
                    <h1 className="ispu-title">Indeks Standar Pencemar Udara (ISPU)</h1>

                    <p className="ispu-description">
                        ISPU adalah angka yang menggambarkan kondisi kualitas udara ambien
                        pada lokasi dan waktu tertentu, berdasarkan dampaknya terhadap kesehatan,
                        nilai estetika, dan makhluk hidup.
                    </p>

                    {error && <p className="indicator-error" role="alert">{error}</p>}

                    <IndicatorList
                        title="Indikator Utama"
                        items={mainIndicators}
                        loading={loading}
                    />

                    <IndicatorList
                        title="Indikator Tambahan"
                        items={subIndicators}
                        loading={loading}
                    />
                </div>
            </div>
        </section>
    );
}

