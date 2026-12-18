import random
import textwrap

def a_or_an(word: str) -> str:
    return "an" if word[:1].lower() in "aeiou" else "a"

def pick_distinct(items, k=2):
    if len(items) <= 1:
        return [random.choice(items) for _ in range(k)]
    chosen = random.sample(items, k=min(k, len(items)))
    while len(chosen) < k:
        chosen.append(random.choice(items))
    return chosen[:k]

def generate_wisdom_text(style="teaching", wrap=92):
    # Themes lean toward grounded, practice-oriented "wisdom" rather than vague mysticism.
    concepts = [
        "the breath between thoughts",
        "the space where choice lives",
        "the practice of returning",
        "the discipline of attention",
        "the art of letting go",
        "the patience of becoming",
        "the quiet work of humility",
        "the kindness that costs nothing",
        "the courage to be honest",
        "the strength of gentleness",
        "the clarity of a simple day",
        "the responsibility of freedom"
    ]

    virtues = [
        "patience","humility","compassion","clarity","courage","equanimity",
        "discipline","gratitude","forgiveness","honesty","presence","restraint",
        "curiosity","steadiness","simplicity","care"
    ]

    human_things = [
        "fear","anger","desire","pride","worry","grief","joy","habit","silence",
        "attention","ego","control","expectation","memory","doubt","hope"
    ]

    verbs = [
        "reveals","softens","teaches","steadies","clarifies","frees",
        "tempers","guides","uncovers","undoes","strengthens","returns"
    ]

    images = [
        "a cup filling drop by drop",
        "a lantern in a long hallway",
        "a river learning its banks",
        "a door that opens inward",
        "a seed breaking its shell",
        "a stone warmed by the sun",
        "a compass settling after a shake"
    ]

    dualities = {
        "a": ["strength","silence","discipline","action","certainty","holding on","speed","speech"],
        "b": ["softness","expression","rest","restraint","not knowing","letting go","slowness","listening"]
    }

    # Short, teacherly lines; some include a practical step.
    frames = [
        "Do not chase {concept}. Notice {a1} {virtue} moment; it {verb} the rest.",
        "When {human} rises, pause. Name it gently. This is how {virtue} begins.",
        "{virtue_cap} is not a mood. It is {a1} {concept}. Practice it when it is inconvenient.",
        "The mind wants {human}; the heart wants {virtue}. Feed the one you wish to become.",
        "Like {image}, {concept} arrives by small returns, not grand leaps.",
        "If you want peace, shorten the distance between impulse and choice.",
        "Carry {virtue} into ordinary hours. Wisdom is built where no one applauds.",
        "Ask before you act: is this true, is this necessary, is this kind.",
        "Do the next right thing, then release the outcome. This is {virtue}.",
        "The price of {human} is attention. Spend it wisely."
    ]

    yin_yang_frames = [
        "Balance is not the absence of {x}; it is the honest meeting of {x} and {y}.",
        "Between {x} and {y}, choose the smaller motion first: one breath, one word, one step.",
        "When you feel pulled toward {x}, invite a little {y}. The middle path is built this way."
    ]

    # Build a 3–6 sentence passage with clearer arc: observe -> practice -> integration.
    n = random.randint(3, 6)
    chosen_concept = random.choice(concepts)
    chosen_image = random.choice(images)

    lines = []
    for i in range(n):
        use_duality = (i == 1 and random.random() < 0.7) or (random.random() < 0.25)
        virtue = random.choice(virtues)
        human = random.choice(human_things)
        verb = random.choice(verbs)

        if use_duality:
            x = random.choice(dualities["a"])
            y = random.choice(dualities["b"])
            line = random.choice(yin_yang_frames).format(x=x, y=y)
        else:
            concept = chosen_concept if random.random() < 0.55 else random.choice(concepts)
            image = chosen_image if random.random() < 0.45 else random.choice(images)
            line = random.choice(frames).format(
                concept=concept,
                virtue=virtue,
                virtue_cap=virtue.capitalize(),
                human=human,
                verb=verb,
                image=image,
                a1=a_or_an(virtue)
            )

        lines.append(line)

    # Optional ending that feels "wise" because it is actionable and humble.
    if random.random() < 0.75:
        closing = random.choice([
            "Start where you are. Return when you forget. Begin again without shame.",
            "Let your practice be quiet and consistent. The results will speak later.",
            "Be strict with your habits and gentle with your heart."
        ])
        lines.append(closing)

    passage = " ".join(lines)
    return "\n".join(textwrap.wrap(passage, width=wrap)) if style == "teaching" else passage

if __name__ == "__main__":
    print("Welcome to the Wisdom Text Generator!\n")
    for _ in range(3):
        print(generate_wisdom_text(style="teaching", wrap=92))
        print("\n---\n")