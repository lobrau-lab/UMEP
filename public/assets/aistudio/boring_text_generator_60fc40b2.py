import random

def generate_boring_text():
    adjectives = [
        "dull", "dim", "stale", "dry", "faded", "grey", "empty", "silent",
        "small", "slow", "worn", "flat", "common", "plain", "unremarkable",
        "solitary", "listless", "unseen", "forgotten"
    ]
    nouns = [
        "room", "corridor", "dust", "corner", "wall", "shadow", "silence",
        "day", "week", "thought", "memory", "sigh", "crumb", "teacup",
        "book", "shelf", "windowpane", "chair", "whisper", "feeling"
    ]
    verbs = [
        "waits", "sits", "rests", "fades", "drifts", "lingers", "falls",
        "remains", "stirs", "passes", "echoes", "collects", "settles",
        "hangs", "exists", "dreams"
    ]
    adverbs = [
        "slowly", "quietly", "vaguely", "wearily", "always", "barely",
        "indifferently", "pointlessly", "monotonously", "rarely", "alone",
        "faintly", "heavily"
    ]
    prepositions = ["in", "on", "by", "of", "through", "beneath", "behind", "around", "without", "with"]

    sentence_structures = [
        "The {adj1} {noun1} {verb1} {adv1} {prep1} the {adj2} {noun2}.",
        "A {adj1} {noun1}, {adv1} {verb1}, {prep1} a {adj2} {noun2}.",
        "An {adj1} {noun1} {verb1} {adv1}, making the {adj2} {noun2} more {adj3}.",
        "Amidst the {adj1} {noun1}, an {adj2} {noun2} {verb1} {adv1}.",
        "Where the {adj1} {noun1} {verb1}, a {adj2} {noun2} {adv1} {hides_or_appears}.",
        "From the {adj1} {noun1}, a {adj2} {noun2} {verb1} {adv1}."
    ]

    hides_or_appears = random.choice(["fades", "sleeps", "waits"])

    # Pick random words for each category, ensure adj3 exists
    adj1 = random.choice(adjectives)
    adj2 = random.choice(adjectives)
    adj3 = random.choice(adjectives) # For the structure that uses three adjectives
    noun1 = random.choice(nouns)
    noun2 = random.choice(nouns)
    verb1 = random.choice(verbs)
    adv1 = random.choice(adverbs)
    prep1 = random.choice(prepositions)

    # Choose a random sentence structure and fill it
    sentence = random.choice(sentence_structures).format(
        adj1=adj1, noun1=noun1, verb1=verb1, adv1=adv1, prep1=prep1,
        adj2=adj2, noun2=noun2, hides_or_appears=hides_or_appears, adj3=adj3
    )

    return sentence.capitalize()

if __name__ == "__main__":
    print("Welcome to the Boring Text Generator.")
    print("Prepare for some utterly uninspiring descriptions...\n")
    for _ in range(5):
        print(generate_boring_text())
