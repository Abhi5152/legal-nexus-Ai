import { Router } from "express";

const router = Router();

// Placeholder routes for authentication
// Since frontend uses Supabase Auth directly, these serve as endpoints for potential server-side operations
// or admin management if needed in future.

router.get("/status", (req, res) => {
    res.json({ status: "Auth service active" });
});

export default router;
