import { useEffect, useMemo, useState } from "react";
import "./CurrentAirCondition.css";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"

const ISPU_MAX = 500;
const POLLING_INTERVAL = 5000;

function getIspuPosition(value) {
    const points = [
        { value: 0, position: 0 },
        { value: 50, position: 20 },
        { value: 100, position: 40 },
        { value: 200, position: 60 },
        { value: 300, position: 80 },
        { value: 500, position: 100 },
    ];

    if (value <= points[0].value) {
        return points[0].position;
    }

    if (value >= points[points.length - 1].value) {
        return points[points.length - 1].position;
    }

    for (let i = 0; i < points.length - 1; i++) {
        const current = points[i];
        const next = points[i + 1];

        if (value >= current.value && value <= next.value) {
            const ratio =
                (value - current.value) /
                (next.value - current.value);

            return (
                current.position +
                ratio *
                (next.position -
                    current.position)
            );
        }
    }

    return 0;
}

function AirChart() {
    const [hover, setHover] = useState(null);
    const [range, setRange] = useState("24 Jam");
    const [chartData, setChartData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [chartError, setChartError] = useState("");

    const width = 900;
    const height = 300;

    const pad = {
        left: 18,
        right: 18,
        top: 24,
        bottom: 42,
    };

    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = ISPU_MAX;

    useEffect(() => {
        const controller = new AbortController();

        const formatLocalDate = (date) => {
            const timezoneOffset =
                date.getTimezoneOffset() * 60_000;

            return new Date(
                date.getTime() - timezoneOffset
            )
                .toISOString()
                .slice(0, 10);
        };

        const loadChartData = async () => {
            setIsLoading(true);
            setChartError("");

            try {
                let endpoint =
                    `${API_BASE_URL}/api/sensor/get-today-data`;

                if (
                    range === "7 Hari" ||
                    range === "30 Hari"
                ) {
                    const endDate = new Date();
                    const startDate = new Date();

                    startDate.setDate(
                        endDate.getDate() -
                        (range === "7 Hari"
                            ? 7
                            : 30)
                    );

                    const query =
                        new URLSearchParams({
                            startDate:
                                formatLocalDate(
                                    startDate
                                ),
                            endDate:
                                formatLocalDate(
                                    endDate
                                ),
                        });

                    endpoint =
                        `${API_BASE_URL}/api/sensor/get-daily-ispu-average?${query.toString()}`;
                }

                const response = await fetch(
                    endpoint,
                    {
                        signal:
                            controller.signal,
                    }
                );

                const payload =
                    await response.json();

                if (
                    !response.ok ||
                    !payload.success ||
                    !Array.isArray(
                        payload.data
                    )
                ) {
                    throw new Error(
                        payload.message ||
                        "Gagal mengambil data grafik ISPU."
                    );
                }

                const formattedData =
                    payload.data
                        .map((item) => ({
                            ...item,
                            time:
                                item.time ||
                                item.date ||
                                item.tanggal ||
                                "-",
                            ispu:
                                item.ispu ??
                                item.averageIspu ??
                                item.rataRataIspu,
                        }))
                        .filter((item) =>
                            Number.isFinite(
                                Number(
                                    item.ispu
                                )
                            )
                        )
                        .map((item) => ({
                            ...item,
                            value: Number(
                                item.ispu
                            ),
                        }));

                setChartData(formattedData);
            } catch (error) {
                if (
                    error.name !==
                    "AbortError"
                ) {
                    setChartError(
                        error.message ||
                        "Gagal mengambil data grafik ISPU."
                    );
                }
            } finally {
                if (
                    !controller.signal.aborted
                ) {
                    setIsLoading(false);
                }
            }
        };

        loadChartData();

        return () =>
            controller.abort();
    }, [range]);

    const points = useMemo(() => {
        if (!chartData.length) {
            return [];
        }

        if (chartData.length === 1) {
            return [
                {
                    ...chartData[0],
                    x:
                        pad.left +
                        innerW / 2,
                    y:
                        pad.top +
                        innerH -
                        (chartData[0].value /
                            max) *
                        innerH,
                },
            ];
        }

        return chartData.map(
            (item, index) => ({
                ...item,
                x:
                    pad.left +
                    (index /
                        (chartData.length -
                            1)) *
                    innerW,
                y:
                    pad.top +
                    innerH -
                    (item.value / max) *
                    innerH,
            })
        );
    }, [
        chartData,
        innerW,
        innerH,
        max,
    ]);

    const line = points
        .map(
            (point, index) =>
                `${index ? "L" : "M"} ${point.x.toFixed(
                    2
                )} ${point.y.toFixed(2)}`
        )
        .join(" ");

    const area = points.length
        ? `${line} L ${points.at(-1).x
        } ${pad.top + innerH} L ${points[0].x
        } ${pad.top + innerH} Z`
        : "";

    const active =
        hover === null
            ? points.at(-1)
            : points[hover];

    const handlePointer = (event) => {
        if (!points.length) {
            return;
        }

        const rect =
            event.currentTarget.getBoundingClientRect();

        const x =
            ((event.clientX - rect.left) /
                rect.width) *
            width;

        const index = Math.max(
            0,
            Math.min(
                points.length - 1,
                Math.round(
                    ((x - pad.left) /
                        innerW) *
                    (points.length -
                        1)
                )
            )
        );

        setHover(index);
    };

    return (
        <div className="air-chart-card">
            <div className="chart-heading">
                <div>
                    <h2>
                        Grafik ISPU{" "}
                        <span>
                            (
                            {range ===
                                "24 Jam"
                                ? "24 Jam Terakhir"
                                : range}
                            )
                        </span>
                    </h2>

                    {!points.length && (
                        <p className="chart-empty">
                            Belum ada data ISPU.
                        </p>
                    )}
                </div>

                <div
                    className="chart-range"
                    role="group"
                    aria-label="Rentang grafik"
                >
                    {[
                        "24 Jam",
                        "7 Hari",
                        "30 Hari",
                    ].map((item) => (
                        <button
                            key={item}
                            className={
                                range === item
                                    ? "selected"
                                    : ""
                            }
                            onClick={() =>
                                setRange(
                                    item
                                )
                            }
                        >
                            {item}
                        </button>
                    ))}
                </div>
            </div>

            {isLoading ? (
                <p className="chart-hint">
                    Memuat data grafik ISPU...
                </p>
            ) : chartError ? (
                <p
                    className="chart-hint"
                    role="alert"
                >
                    {chartError}
                </p>
            ) : (
                <>
                    <div
                        className="chart-wrap"
                        onPointerMove={
                            handlePointer
                        }
                        onPointerLeave={() =>
                            setHover(null)
                        }
                    >
                        <svg
                            className="air-chart"
                            viewBox={`0 0 ${width} ${height}`}
                            role="img"
                            aria-label="Grafik perubahan ISPU"
                        >
                            <defs>
                                <linearGradient
                                    id="ispuArea"
                                    x1="0"
                                    x2="0"
                                    y1="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#16a34a"
                                        stopOpacity=".26"
                                    />

                                    <stop
                                        offset="100%"
                                        stopColor="#16a34a"
                                        stopOpacity="0"
                                    />
                                </linearGradient>

                                <filter id="chartGlow">
                                    <feGaussianBlur
                                        stdDeviation="5"
                                        result="blur"
                                    />

                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>
                            </defs>

                            {[
                                0,
                                100,
                                200,
                                300,
                                400,
                                500,
                            ].map(
                                (value) => {
                                    const y =
                                        pad.top +
                                        innerH -
                                        (value /
                                            max) *
                                        innerH;

                                    return (
                                        <g
                                            key={
                                                value
                                            }
                                        >
                                            <line
                                                x1={
                                                    pad.left
                                                }
                                                x2={
                                                    width -
                                                    pad.right
                                                }
                                                y1={
                                                    y
                                                }
                                                y2={
                                                    y
                                                }
                                                className="chart-grid-line"
                                            />

                                            <text
                                                x="0"
                                                y={
                                                    y +
                                                    4
                                                }
                                                className="chart-axis-label"
                                            >
                                                {
                                                    value
                                                }
                                            </text>
                                        </g>
                                    );
                                }
                            )}

                            <path
                                d={area}
                                className="chart-area"
                            />

                            <path
                                d={line}
                                className="chart-line"
                                filter="url(#chartGlow)"
                            />

                            {points.map(
                                (
                                    point,
                                    index
                                ) => (
                                    <circle
                                        key={
                                            index
                                        }
                                        cx={
                                            point.x
                                        }
                                        cy={
                                            point.y
                                        }
                                        r={
                                            hover ===
                                                index
                                                ? 6
                                                : 3.5
                                        }
                                        className={
                                            hover ===
                                                index
                                                ? "chart-point active"
                                                : "chart-point"
                                        }
                                    />
                                )
                            )}

                            {hover !==
                                null &&
                                active && (
                                    <line
                                        x1={
                                            active.x
                                        }
                                        x2={
                                            active.x
                                        }
                                        y1={
                                            pad.top
                                        }
                                        y2={
                                            pad.top +
                                            innerH
                                        }
                                        className="chart-crosshair"
                                    />
                                )}
                        </svg>

                        {hover !==
                            null &&
                            active && (
                                <div
                                    className="chart-tooltip"
                                    style={{
                                        left: `${(active.x /
                                            width) *
                                            100
                                            }%`,
                                        top: `${(active.y /
                                            height) *
                                            100
                                            }%`,
                                    }}
                                >
                                    <span>
                                        {
                                            active.time
                                        }
                                    </span>

                                    <strong>
                                        {
                                            active.value
                                        }
                                    </strong>

                                    <em>
                                        ISPU
                                    </em>
                                </div>
                            )}
                    </div>

                    <div className="chart-footer">
                        <div>
                            <span className="legend-dot" />
                            ISPU
                        </div>

                        <span className="chart-hint">
                            Gerakkan mouse
                            di atas
                            grafik untuk
                            melihat detail
                        </span>
                    </div>
                </>
            )}
        </div>
    );
}

export default function CurrentAirCondition() {
    const [currentData, setCurrentData] =
        useState(null);

    const [currentError, setCurrentError] =
        useState("");

    useEffect(() => {
        let isMounted = true;
        let controller =
            new AbortController();

        const loadCurrentData = async () => {
            controller.abort();
            controller =
                new AbortController();

            try {
                const response =
                    await fetch(
                        `${API_BASE_URL}/api/sensor/get-current-data`,
                        {
                            signal:
                                controller.signal,
                        }
                    );

                const payload =
                    await response.json();

                if (
                    !response.ok ||
                    !payload.success
                ) {
                    throw new Error(
                        payload.message ||
                        "Gagal mengambil data ISPU terkini."
                    );
                }

                if (isMounted) {
                    setCurrentData(
                        payload.data
                    );
                    setCurrentError("");
                }
            } catch (error) {
                if (
                    error.name !==
                    "AbortError" &&
                    isMounted
                ) {
                    setCurrentError(
                        error.message ||
                        "Gagal mengambil data ISPU terkini."
                    );
                }
            }
        };

        loadCurrentData();

        const interval =
            setInterval(
                loadCurrentData,
                POLLING_INTERVAL
            );

        return () => {
            isMounted = false;
            clearInterval(interval);
            controller.abort();
        };
    }, []);

    const rawIspu = Number(
        currentData?.ispu
    );

    const ispu = Number.isFinite(
        rawIspu
    )
        ? Math.min(
            ISPU_MAX,
            Math.max(0, rawIspu)
        )
        : 0;

    const ispuPosition =
        getIspuPosition(ispu);

    const sensorParameters = [
        {
            symbol: "PM2.5",
            name: "PM2.5",
            value:
                currentData?.debuHalus,
            unit: "µg/m³",
            description:
                "Partikulat Halus",
        },
        {
            symbol: "CO",
            name: "CO",
            value: currentData?.co,
            unit: "ppm",
            description:
                "Karbon Monoksida",
        },
        {
            symbol: "CO₂",
            name: "CO2",
            value: currentData?.co2,
            unit: "ppm",
            description:
                "Karbon Dioksida",
        },
        {
            symbol: "Asap",
            name: "Asap",
            value: currentData?.asap,
            unit: "%",
            description:
                "Kadar Asap",
        },
        {
            symbol: "Suhu",
            name: "Suhu",
            value: currentData?.suhu,
            unit: "°C",
            description:
                "Suhu Lingkungan",
        },
        {
            symbol: "RH",
            name: "Kelembapan",
            value:
                currentData?.kelembaban,
            unit: "%",
            description:
                "Kelembapan Udara",
        },
    ];

    return (
        <section className="current-air-condition">
            <div className="container">
                <div className="air-condition-header">
                    <div>
                        <h1>
                            Kondisi{" "}
                            <span>Udara</span>
                        </h1>

                        <p>
                            Pantau kualitas
                        </p>
                    </div>

                    <div className="condition-meta">
                        <div>
                            <span>
                                Terakhir diperbarui
                            </span>

                            <strong>
                                {new Intl.DateTimeFormat(
                                    "id-ID",
                                    {
                                        dateStyle: "long",
                                        timeStyle: "short",
                                    }
                                ).format(
                                    currentData?.time
                                        ? new Date(currentData.time)
                                        : new Date()
                                )}
                            </strong>
                        </div>
                    </div>
                </div>

                {currentError && (
                    <p
                        className="chart-hint"
                        role="alert"
                    >
                        {currentError}
                    </p>
                )}

                <div className="condition-dashboard">
                    <article className="ispu-card">
                        <div className="ispu-top">
                            <span>
                                Indeks Standar Pencemar Udara
                            </span>
                        </div>

                        <div className="ispu-value">
                            {currentData
                                ? ispu
                                : "-"}
                        </div>

                        <div className="ispu-status">
                            <span>
                                ●
                            </span>{" "}
                            {currentData?.kategoriIspu ||
                                "-"}
                        </div>

                        <div className="ispu-meter">
                            <i
                                style={{
                                    width: `${Math.min(
                                        ((currentData?.ispu ?? 0) / 500) * 100,
                                        100
                                    )}%`,
                                }}
                            />

                            <span />
                            <span />
                            <span />
                            <span />
                            <b />
                        </div>

                        <div className="meter-labels">
                            <span>0</span>
                            <span>100</span>
                            <span>200</span>
                            <span>300</span>
                            <span>400</span>
                            <span>500</span>
                        </div>

                        <p>
                            Nilai dan kategori
                            ISPU terkini
                            dari sensor
                            AIRIS.
                        </p>
                    </article>

                    <AirChart />
                </div>

                <div className="gas-section">
                    <div className="section-heading">
                        <div>
                            <span>
                                DATA SENSOR
                            </span>

                            <h2>
                                Gas dan
                                Parameter yang
                                Diukur
                            </h2>
                        </div>

                        <p>
                            Nilai terkini
                            dari sensor
                            AIRIS
                        </p>
                    </div>

                    <div className="gas-grid">
                        {sensorParameters.map(
                            (
                                parameter,
                                index
                            ) => (
                                <article
                                    className={`gas-card gas-${index}`}
                                    key={
                                        parameter.name
                                    }
                                >
                                    <div className="gas-symbol">
                                        {
                                            parameter.symbol
                                        }
                                    </div>

                                    <div>
                                        <strong>
                                            {parameter.value ??
                                                "-"}
                                            <small>
                                                {parameter.value !=
                                                    null
                                                    ? parameter.unit
                                                    : ""}
                                            </small>
                                        </strong>

                                        <span>
                                            {
                                                parameter.description
                                            }
                                        </span>
                                    </div>

                                    <div className="gas-spark">
                                        <span />
                                    </div>
                                </article>
                            )
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}