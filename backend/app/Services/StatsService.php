<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\Clock;

/**
 * Statistik penjualan dihitung dari pesanan sungguhan di MongoDB (bukan data contoh).
 * Pesanan "terbayar" = bukan dibatalkan dan bukan menunggu pembayaran. Hari dikelompokkan menurut WIB.
 */
class StatsService
{
    /**
     * @return array{series:array<int,array{date:string,total:int,orders:int}>,revenue:int,orders:int,avgOrder:int,previousRevenue:int,growthPct:float|null,from:string,to:string}
     */
    public function sales(User $viewer, int $days = 30): array
    {
        $days = max(1, min(366, $days));
        $today = Clock::wib();
        $fromDay = $today->subDays($days - 1)->startOfDay();
        $prevFromDay = $fromDay->subDays($days);

        // Ambil pesanan sejak awal periode pembanding (UTC = WIB − 7 jam).
        $sinceIso = Clock::iso($prevFromDay->subHours(Clock::WIB_OFFSET_HOURS));
        $query = Order::query()->where('createdAt', '>=', $sinceIso)->whereNotIn('status', ['menunggu_pembayaran', 'dibatalkan']);

        if ($viewer->isSeller()) {
            $ids = Product::query()->where('shopId', $viewer->shopId)->get()->map->getKey()->all();
            $query->whereIn('items.productId', $ids);
        }

        $series = [];
        for ($i = 0; $i < $days; $i++) {
            $series[$fromDay->addDays($i)->format('Y-m-d')] = ['date' => $fromDay->addDays($i)->format('Y-m-d'), 'total' => 0, 'orders' => 0];
        }
        $previous = 0;
        $prevStart = $prevFromDay->format('Y-m-d');
        $curStart = $fromDay->format('Y-m-d');

        foreach ($query->get() as $o) {
            $day = Clock::wib(\Carbon\CarbonImmutable::parse($o->createdAt))->format('Y-m-d');
            if ($day >= $curStart && isset($series[$day])) {
                $series[$day]['total'] += $o->total();
                $series[$day]['orders']++;
            } elseif ($day >= $prevStart && $day < $curStart) {
                $previous += $o->total();
            }
        }

        $revenue = array_sum(array_column($series, 'total'));
        $count = array_sum(array_column($series, 'orders'));

        return [
            'series' => array_values($series),
            'revenue' => $revenue,
            'orders' => $count,
            'avgOrder' => $count ? (int) round($revenue / $count) : 0,
            'previousRevenue' => $previous,
            'growthPct' => $previous > 0 ? round((($revenue - $previous) / $previous) * 100, 1) : null,
            'from' => $curStart,
            'to' => $today->format('Y-m-d'),
        ];
    }
}
