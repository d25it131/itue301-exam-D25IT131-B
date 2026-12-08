/**
 * Logs each HTTP request in the format:
 * [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 */
const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const durationMs = Number(endTime - startTime) / 1e6;
    console.log(
      `[${req.method}] ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(2)} ms`
    );
  });

  next();
};

module.exports = requestLogger;
