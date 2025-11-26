import amqp from "amqplib";

async function main() {
  console.log("Starting Peril server...");

  const connectionString = "amqp://guest:guest@localhost:5672/";
  const broker = await amqp.connect(connectionString);

  console.log("The connection was successful!");

  console.log(broker);

  process.on("SIGINT", () => {
    console.log("Shutting down the connection.");
  });
}

main().catch(async (err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
