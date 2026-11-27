<?php

namespace App\Models;

/**
 * Koleksi tickets (pesan bantuan). ID berupa "BTN-0001".
 * { id, userId?, name, contact, category, orderId?, subject, status, createdAt, updatedAt, thread[{by,name,text,at}] }
 */
class Ticket extends MongoModel
{
    protected $table = 'tickets';

    protected $keyType = 'string';

    protected static string $sequence = '';
}
