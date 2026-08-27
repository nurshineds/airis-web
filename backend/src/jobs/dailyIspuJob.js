const cron = require("node-cron");

const {
    calculateDailyIspuAverageByDate,
} = require("../controllers/sensorController");

const {
    getLocalNow,
} = require("../utils/dateHelper");

function getYesterdayDate() {
    const yesterday =
        getLocalNow();

    yesterday.setUTCDate(
        yesterday.getUTCDate() - 1
    );

    const year =
        yesterday.getUTCFullYear();

    const month = String(
        yesterday.getUTCMonth() + 1
    ).padStart(2, "0");

    const day = String(
        yesterday.getUTCDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

cron.schedule(
    "0 0 * * *",
    async () => {
        const tanggal =
            getYesterdayDate();

        console.log(
            `[Daily ISPU] Menghitung rata-rata tanggal ${tanggal}...`
        );

        try {
            const result =
                await calculateDailyIspuAverageByDate(
                    tanggal
                );

            if (!result) {
                console.log(
                    `[Daily ISPU] Tidak ada data untuk ${tanggal}.`
                );

                return;
            }

            console.log(
                `[Daily ISPU] Berhasil menyimpan rata-rata ${tanggal}.`
            );
        } catch (error) {
            console.error(
                "[Daily ISPU] Error:",
                error
            );
        }
    },
    {
        timezone: "Asia/Jakarta",
    }
);

console.log(
    "[Daily ISPU] Cron job aktif."
);