// The tests don't read .env. They make and check their own tokens, so a fake secret is enough.
// It must be at least 32 characters long, like the real one (see src/utils/tokens.ts).
process.env.JWT_SECRET = "fake-secret-for-the-tests-only-0123456789";
