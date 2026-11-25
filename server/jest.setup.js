// The tests don't read .env. They make and check their own tokens, so a fake secret is enough.
process.env.JWT_SECRET = "test-secret";
