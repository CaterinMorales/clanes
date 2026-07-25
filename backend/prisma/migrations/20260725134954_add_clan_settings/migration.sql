-- CreateTable
CREATE TABLE "ClanSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "teamspeakUrl" TEXT,
    "discordUrl" TEXT,
    "whatsappUrl" TEXT,
    "youtubeUrl" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClanSettings_pkey" PRIMARY KEY ("id")
);
