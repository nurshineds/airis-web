import { useEffect, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import { Link } from "react-router-dom";
import "./Hero.css";
import heroImage from "../../assets/images/hero.png";

export default function Hero() {
    const [currentData, setCurrentData] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

    useEffect(() => {
        const fetchCurrentData = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/sensor/get-current-data`);

                if (!response.ok) {
                    throw new Error(
                        `HTTP error! status: ${response.status}`
                    );
                }

                const result = await response.json();

                if (result.success) {
                    setCurrentData(result.data);
                } else {
                    console.error(
                        "Gagal mengambil data sensor:",
                        result.message
                    );
                }
            } catch (error) {
                console.error(
                    "Error mengambil data sensor:",
                    error
                );
            } finally {
                setLoading(false);
            }
        };

        fetchCurrentData();

        const interval = setInterval(() => {
            fetchCurrentData();
        }, 10000);

        return () => clearInterval(interval);
    }, [API_BASE_URL]);

    const formatDateTime = (time) => {
        if (!time) return "-";

        const date = new Date(time);

        return new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Jakarta",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        })
            .format(date)
            .replace(",", " ·");
    };

    return (
        <section
            className="hero"
            style={{ backgroundImage: `url(${heroImage})` }}
        >
            <div className="hero-glow hero-glow-one" />
            <div className="hero-glow hero-glow-two" />
            <div className="hero-grid" aria-hidden="true" />

            <div className="container hero-inner">
                <div className="hero-content">
                    <h1>
                        Udara sehat,
                        <br />
                        <span>madrasah hebat.</span>
                    </h1>

                    <p className="hero-description">
                        AIRIS membantu memantau kualitas udara di lingkungan
                        madrasah dengan data yang mudah dipahami dan
                        rekomendasi tindakan yang tepat.
                    </p>

                    <div className="hero-actions">
                        <Link
                            to="/KondisiUdara"
                            className="hero-button"
                        >
                            Pantau Kondisi Udara
                            <FiArrowRight />
                        </Link>
                    </div>
                </div>

                <div className="hero-dashboard">
                    <div className="dashboard-topline">
                        <div>
                            <strong>Indeks Kualitas Udara</strong>
                        </div>
                    </div>

                    <div className="aqi-main">
                        <div className="aqi-number">
                            {loading
                                ? "..."
                                : currentData?.ispu ?? "-"}
                        </div>

                        <div className="aqi-status">
                            <span className="status-pill">
                                {loading
                                    ? "Memuat..."
                                    : currentData?.kategoriIspu ?? "-"}
                            </span>

                            <small>
                                Kondisi udara saat ini
                            </small>
                        </div>
                    </div>

                    <div className="aqi-meter">
                        <span
                            style={{
                                width: `${Math.min(
                                    ((currentData?.ispu ?? 0) / 500) * 100,
                                    100
                                )}%`,
                            }}
                        />
                    </div>

                    <div className="dashboard-footer">
                        <span>Terakhir diperbarui</span>

                        <strong>
                            {loading
                                ? "Memuat..."
                                : currentData?.time
                                    ? `${formatDateTime(
                                        currentData.time
                                    )} WIB`
                                    : "-"}
                        </strong>
                    </div>
                </div>
            </div>

            <div className="hero-scroll-hint">
                <span />
                Scroll untuk menjelajah
            </div>
        </section>
    );
}