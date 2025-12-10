# learn-pub-sub-typescript-starter (Peril)

This is the starter code used in Boot.dev's [Learn Pub/Sub](https://www.boot.dev/courses/learn-pub-sub-rabbitmq-typescript) course.

## Set up

1. Make sure that the RabbitMQ Docker Container is running in the background. To start it, run:

  ```sh
  pnpm run rabbit:start
  ```
  
2. Run the TypeScript server.

  ```sh
  pnpm run server
  ```

## Using RabbitMQ

When RabbitMQ is running, the server itself will run on port `5672`. To access the web client, visit http://localhost:15672/.

## Tech

- [MessagePack](https://msgpack.org/)
