<?php

require 'flight/autoload.php';

$dsn = 'pgsql:host=127.0.0.1;port=5432;dbname=postgres';
$user = 'postgres';
$password = 'postgres';

try {
    // Establishing the connection
    $dbh = new PDO($dsn, $user, $password);

} catch (PDOException $e) {
    // Handle failures
    echo "A connection error occurred.";

    // Debugging only (Avoid showing this in production!)
    echo "Detail: " . $e->getMessage();

    exit();
}

Flight::set('flight.handle_errors', false);

Flight::route('/', function() {
  Flight::render('main');
});

Flight::route('GET /api/objets', function() use ($dbh) {
    $reponse = $dbh->query("SELECT id, nom, type, niveau, path, ST_X(position::geometry) as lat, ST_Y(position::geometry) as long FROM objets as long");
    $objets = $reponse->fetchAll(PDO::FETCH_ASSOC);
    Flight::json($objets);
});

Flight::start(); ?>