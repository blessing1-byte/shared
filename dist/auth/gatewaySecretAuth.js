export function verifyGatewaySecret(GATEWAY_SECRET) {
    return function (req, res, next) {
        const expectedSecret = GATEWAY_SECRET;
        if (!expectedSecret) {
            return next(new Error("gateway secret was not set"));
        }
        const incomingSecret = req.header("x-gateway-secret");
        if (!incomingSecret || incomingSecret !== expectedSecret) {
            return next(new Error("forbidden"));
        }
        next();
    };
}
//# sourceMappingURL=gatewaySecretAuth.js.map