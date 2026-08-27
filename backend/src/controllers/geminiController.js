const { generateText } = require("../services/gemini");
const { loadPrompt } = require("../utils/loadPrompt");

exports.generateAirQuality = async (req, res) => {
    try{
        const {
            suhu,
            kelembaban,
            co2,
            asap,
            co,
            debuHalus
        } = req.body;

        if(
            suhu === undefined ||
            kelembaban === undefined ||
            co2 === undefined ||
            asap === undefined ||
            co === undefined ||
            debuHalus === undefined
        ){
            return res.status(400).json({
                success: false,
                message: "Data sensor tidak lengkap."
            });
        }

        const prompt = loadPrompt("qualityPrompt.txt", {
            suhu: suhu,
            kelembaban: kelembaban,
            co2: co2,
            asap: asap,
            co: co,
            debuHalus: debuHalus
        });

        const analysis = await generateText(prompt, {
            maxOutputTokens: 4096,
            temperature: 0.3
        });

        return res.status(200).json({
            success: true,
            message: "Analisis udara berhasil.",
            data: {
                type: "air quality",
                sensor: {suhu, kelembaban, co2, asap, co, debuHalus},
                result: analysis
            }
        });
    } catch(error){
        console.error("Analisa kualitas udara error: ", error);
        return res.status(500).json({
            succes: false,
            message: "Gagal menganalisis kualitas udara.",
            error: error.message
        });
    }
}

exports.generateHealthRecom = async (req, res) => {
    try{
        const { symptoms, age } = req.body;

        if(!symptoms || (Array.isArray(symptoms) && symptoms.length === 0)){
            return res.status(400).json({
                success: false,
                message: "Gejala harus diisi."
            });
        }

        const symptomText = Array.isArray(symptoms) ? symptoms.join(", ") : String(symptoms);

        const prompt = loadPrompt("healthPrompt.txt", {
            symptoms: symptomText,
            age: age || "-"
        });

        const recommendation = await generateText(prompt, {
            maxOutputTokens: 4096,
            temperature: 0.4
        });

        return res.status(200).json({
            success: true,
            message: "Rekomendasi kesehatan berhasil.",
            data: {
                type: "health recommendation",
                input: { symptoms: symptomText, age },
                result: recommendation
            }
        });
    } catch(error){
        console.error("Rekomendasi kesehatan error: ", error);
        return res.status(500).json({
            success: false,
            message: "Gagal membuat rekomendasi kesehatan.",
            error: error.message
        });
    }
}