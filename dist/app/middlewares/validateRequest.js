"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Validates { body, query, params, cookies } against a zod schema.
 * On success the parsed (cleaned / defaulted) body replaces req.body.
 * On failure the ZodError goes to the global error handler.
 */
const validateRequest = (schema) => async (req, _res, next) => {
    try {
        const parsed = await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
            cookies: req.cookies,
        });
        if (parsed?.body !== undefined) {
            req.body = parsed.body;
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.default = validateRequest;
