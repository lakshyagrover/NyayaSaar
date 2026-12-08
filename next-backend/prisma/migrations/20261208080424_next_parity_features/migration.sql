-- AlterTable
ALTER TABLE "cases" ADD COLUMN     "bookmarked" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "citations" ADD COLUMN     "bookmarked" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "summaries" ADD COLUMN     "reviewed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "barCouncilState" TEXT,
ADD COLUMN     "barNumber" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "courtName" TEXT,
ADD COLUMN     "designation" TEXT,
ADD COLUMN     "emailVerified" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "enrollmentYear" INTEGER,
ADD COLUMN     "institution" TEXT,
ADD COLUMN     "languagesKnown" TEXT,
ADD COLUMN     "officeAddress" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "specialization" TEXT;

-- CreateTable
CREATE TABLE "verification_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE INDEX "verification_tokens_userId_idx" ON "verification_tokens"("userId");

-- AddForeignKey
ALTER TABLE "verification_tokens" ADD CONSTRAINT "verification_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
