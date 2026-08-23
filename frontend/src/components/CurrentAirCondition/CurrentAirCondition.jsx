import { useEffect, useMemo, useState } from "react";
import "./CurrentAirCondition.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const ISPU_MAX = 500;

function AirChart() {
    const [hover, setHover] = useState(null);
    const [range, setRange] = useState("24 Jam");
    const [chartData, setChartData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [chartError, setChartError] = useState("");
    const width = 900;
    const height = 300;
    const pad = { left: 18, right: 18, top: 24, bottom: 42 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = ISPU_MAX;

    useEffect(() => {
        const controller = new AbortController();

        const formatLocalDate = (date) => {
            const timezoneOffset = date.getTimezoneOffset() * 60_000;
            return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 10);
        };

        const loadChartData = async () => {
            setIsLoading(true);
            setChartError("");

            try {
                let endpoint = `${API_BASE_URL}/api/sensor/get-today-data`;

                if (range === "7 Hari" || range === "30 Hari") {
                    const endDate = new Date();
                    const startDate = new Date();
                    startDate.setDate(endDate.getDate() - (range === "7 Hari" ? 7 : 30));

                    const query = new URLSearchParams({
                        startDate: formatLocalDate(startDate),
                        endDate: formatLocalDate(endDate),
                    });
                    endpoint = `${API_BASE_URL}/api/sensor/get-daily-ispu-average?${query.toString()}`;
                }

                const response = await fetch(endpoint, { signal: controller.signal });
                const payload = await response.json();
                if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
                    throw new Error(payload.message || "Gagal mengambil data grafik ISPU.");
                }

                setChartData(
                    payload.data
                        .map((item) => ({
                            ...item,
                            time: item.time || item.date || item.tanggal || "-",
                            ispu: item.ispu ?? item.averageIspu ?? item.rataRataIspu,
                        }))
                        .filter((item) => Number.isFinite(Number(item.ispu)))
                        .map((item) => ({ ...item, value: Number(item.ispu) }))
                );
            } catch (error) {
                if (error.name !== "AbortError") {
                    setChartError(error.message || "Gagal mengambil data grafik ISPU.");
                }
            } finally {
                if (!controller.signal.aborted) setIsLoading(false);
            }
        };

        loadChartData();
        return () => controller.abort();
    }, [range]);

    const points = useMemo(() => chartData.map((item, index) => ({
        ...item,
        x: pad.left + (index / (chartData.length - 1)) * innerW,
        y: pad.top + innerH - (item.value / max) * innerH,
    })), []);

    const line = points.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
    const area = points.length ? `${line} L ${points.at(-1).x} ${pad.top + innerH} L ${points[0].x} ${pad.top + innerH} Z` : "";
    const active = hover === null ? points.at(-1) : points[hover];

    const handlePointer = (event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * width;
        const index = Math.max(0, Math.min(points.length - 1, Math.round(((x - pad.left) / innerW) * (points.length - 1))));
        setHover(index);
    };

    return (
        <div className="air-chart-card">
            <div className="chart-heading">
                <div>
                    <span className="chart-kicker">REAL-TIME MONITORING</span>
                    <h2>Grafik ISPU <span>(24 Jam Terakhir)</span></h2>
                </div>
                <div className="chart-range" role="group" aria-label="Rentang grafik">
                    {["24 Jam", "7 Hari", "30 Hari"].map((item) => (
                        <button key={item} className={range === item ? "selected" : ""} onClick={() => setRange(item)}>{item}</button>
                    ))}
                </div>
            </div>

            {isLoading ? <p className="chart-hint">Memuat data grafik ISPU...</p> : chartError ? <p className="chart-hint" role="alert">{chartError}</p> : !points.length ? <p className="chart-hint">Belum ada data ISPU hari ini.</p> : <><div className="chart-wrap" onPointerMove={handlePointer} onPointerLeave={() => setHover(null)}>
                <svg className="air-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Grafik perubahan ISPU">
                    <defs>
                        <linearGradient id="ispuArea" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#16a34a" stopOpacity=".26" />
                            <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
                        </linearGradient>
                        <filter id="chartGlow"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
                    </defs>
                    {[0, 50, 100, 200, 300, 500].map((value) => {
                        const y = pad.top + innerH - (value / max) * innerH;
                        return <g key={value}><line x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="chart-grid-line" /><text x="0" y={y + 4} className="chart-axis-label">{value}</text></g>;
                    })}
                    <line x1={pad.left} x2={width - pad.right} y1={pad.top + innerH / 2} y2={pad.top + innerH / 2} className="chart-limit" />
                    <path d={area} className="chart-area" />
                    <path d={line} className="chart-line" filter="url(#chartGlow)" />
                    {points.map((p, index) => <circle key={index} cx={p.x} cy={p.y} r={hover === index ? 6 : 3.5} className={hover === index ? "chart-point active" : "chart-point"} />)}
                    {hover !== null && <line x1={active.x} x2={active.x} y1={pad.top} y2={pad.top + innerH} className="chart-crosshair" />}
                </svg>

                {hover !== null && (
                    <div className="chart-tooltip" style={{ left: `${(active.x / width) * 100}%`, top: `${(active.y / height) * 100}%` }}>
                        <span>{active.time}</span>
                        <strong>{active.value}</strong>
                        <em>ISPU · Baik</em>
                    </div>
                )}
            </div>

            <div className="chart-footer">
                <div><span className="legend-dot" /> ISPU</div>
                <span className="chart-hint">Gerakkan mouse di atas grafik untuk melihat detail</span>
            </div></>}
        </div>
    );
}

export default function CurrentAirCondition() {
    const [currentData, setCurrentData] = useState(null);
    const [currentError, setCurrentError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const loadCurrentData = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/sensor/get-current-data`, { signal: controller.signal });
                const payload = await response.json();
                if (!response.ok || !payload.success) {
                    throw new Error(payload.message || "Gagal mengambil data ISPU terkini.");
                }
                setCurrentData(payload.data);
                setCurrentError("");
            } catch (error) {
                if (error.name !== "AbortError") setCurrentError(error.message || "Gagal mengambil data ISPU terkini.");
            }
        };

        loadCurrentData();
        return () => controller.abort();
    }, []);

    const ispu = Math.min(ISPU_MAX, Math.max(0, Number(currentData?.ispu) || 0));
    const sensorParameters = [
        { symbol: "PM2.5", name: "Debu Halus", value: currentData?.debuHalus, unit: "µg/m³", description: "Partikulat halus" },
        { symbol: "CO", name: "CO", value: currentData?.co, unit: "ppm", description: "Karbon Monoksida" },
        { symbol: "CO₂", name: "CO2", value: currentData?.co2, unit: "ppm", description: "Karbon Dioksida" },
        { symbol: "Asap", name: "Asap", value: currentData?.asap, unit: "", description: "Indeks asap" },
        { symbol: "Suhu", name: "Suhu", value: currentData?.suhu, unit: "°C", description: "Suhu Lingkungan" },
        { symbol: "RH", name: "Kelembapan", value: currentData?.kelembaban, unit: "%", description: "Kelembapan Udara" },
    ];

    return (
        <section className="current-air-condition">
            <div className="container">
                <div className="air-condition-header">
                    <div>
                        <span className="condition-eyebrow"><span /> LIVE AIR QUALITY</span>
                        <h1>Kondisi <span>Udara</span></h1>
                        <p>Pantau kualitas udara secara real-time dan riwayat perubahannya dengan data terukur dari sensor AIRIS.</p>
                    </div>
                    <div className="condition-meta">
                        <div><span>Waktu</span><strong>{currentData?.time ? new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(new Date(currentData.time)) : "-"}</strong></div>
                    </div>
                </div>

                {currentError && <p className="chart-hint" role="alert">{currentError}</p>}

                <div className="condition-dashboard">
                    <article className="ispu-card">
                        <div className="ispu-top"><span>INDEKS ISPU</span><span className="ispu-live"><i /> LIVE</span></div>
                        <div className="ispu-value">{currentData ? ispu : "-"}</div>
                        <div className="ispu-status"><span>●</span> {currentData?.kategoriIspu || "-"}</div>
                        <div className="ispu-meter"><i style={{ left: `${(ispu / ISPU_MAX) * 100}%` }} /><span /><span /><span /><span /><b /></div>
                        <div className="meter-labels"><span>0</span><span>50</span><span>100</span><span>200</span><span>300</span><span>500</span></div>
                        <p>Nilai dan kategori ISPU terkini dari sensor AIRIS.</p>
                    </article>
                    <AirChart />
                </div>

                <div className="gas-section">
                    <div className="section-heading"><div><span>DATA SENSOR</span><h2>Gas dan Parameter yang Diukur</h2></div><p>Nilai terkini dari sensor AIRIS</p></div>
                    <div className="gas-grid">
                        {sensorParameters.map((parameter, index) => (
                            <article className={`gas-card gas-${index}`} key={parameter.name}>
                                <div className="gas-symbol">{parameter.symbol}</div>
                                <div>
                                    <strong>
                                        {parameter.value ?? "-"}<small>{parameter.value != null ? parameter.unit : ""}</small>
                                    </strong>
                                    <span>{parameter.description}</span>
                                </div>
                                <b className="gas-status"><i /> Live</b>
                                <div className="gas-spark"><span /></div>
                            </article>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

