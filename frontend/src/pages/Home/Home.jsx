import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar/Navbar";
import Hero from "../../components/Hero/Hero";
import About from "../../components/About/About";
import Indicators from "../../components/Indicators/Indicators";
import AIRecommendation from "../../components/AIRecommendation/AIRecommendation";
import GuideLines from "../../components/GuideLines/GuideLines";
import Footer from "../../components/Footer/Footer";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const getItems = (payload) => {
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.data?.content)) return payload.data.content;
    if (Array.isArray(payload.content)) return payload.content;
    return [];
};

const normalizeIndicator = (item) => ({
    ...item,
    title: item.title || item.name || item.judul || "Indikator",
    content: item.content || item.description || item.deskripsi || "",
    symbol: item.symbol || item.kode || "•",
});

export default function Home() {
    const [homeData, setHomeData] = useState({
        about: null,
        indicators: [],
        guides: [],
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        const fetchContentByType = async (type) => {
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

            return getItems(payload).map(normalizeIndicator);
        };

        const fetchHomepageContent = async () => {
            try {
                const [homeResponse, mainIndicators, subIndicators] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/content/get-home-content`, {
                        signal: controller.signal,
                    }),
                    fetchContentByType("mainIndicator"),
                    fetchContentByType("subIndicator"),
                ]);

                const homeResult = await homeResponse.json();

                if (!homeResponse.ok || !homeResult.success) {
                    throw new Error(homeResult.message || "Gagal memuat konten homepage.");
                }

                setHomeData({
                    about: homeResult.data.about,
                    indicators: [...mainIndicators, ...subIndicators],
                    guides: homeResult.data.guides,
                });
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Gagal memuat konten homepage:", error);
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        fetchHomepageContent();
        return () => controller.abort();
    }, []);

    return (
        <>
            <Navbar />
            <Hero />

            <About about={homeData.about} loading={loading} />
            <Indicators indicators={homeData.indicators} loading={loading} />
            <AIRecommendation />
            <GuideLines guides={homeData.guides} loading={loading} />

            <Footer />
        </>
    );
}

