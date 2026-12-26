from datetime import date, timedelta


def review(ease: float, interval: int, repetitions: int, quality: int) -> dict:
    quality = max(0, min(5, quality))
    if quality < 3:
        return {
            "ease": ease,
            "interval_days": 1,
            "repetitions": 0,
            "due_on": date.today() + timedelta(days=1),
            "lapsed": True,
        }
    ease = max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))
    if repetitions <= 0:
        interval = 1
    elif repetitions == 1:
        interval = 6
    else:
        interval = max(1, round(interval * ease))
    return {
        "ease": ease,
        "interval_days": interval,
        "repetitions": repetitions + 1,
        "due_on": date.today() + timedelta(days=interval),
        "lapsed": False,
    }
