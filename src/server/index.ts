import amqp from 'amqplib';

async function main() {
  console.log('Starting Peril server...');
}

main().catch(async (err) => {
  try {
    const connectionString = 'amqp://guest:guest@localhost:5672/';
    const broker = await amqp.connect(connectionString);

    console.log('The connection was successful!');

    process.on('SIGINT', () => {
      console.log('Shutting down the connection.');
    });
  } catch {
    console.error('Fatal error:', err);
    process.exit(1);
  }
});
