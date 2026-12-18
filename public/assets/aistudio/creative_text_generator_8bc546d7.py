import random

def generate_creative_text():
    adjectives = ["shimmering", "ancient", "whispering", "luminous", "forgotten", "velvet", "silent", "eerie", "vibrant", "fragrant"]
    nouns = ["forest", "mountain", "river", "castle", "dream", "shadow", "echo", "crystal", "labyrinth", "starfall"]
    verbs = ["dances", "sleeps", "whispers", "glimmers", "awakens", "fades", "drifts", "weaves", "hides", "sings"]
    adverbs = ["softly", "eternally", "mysteriously", "gently", "vaguely", "silently", "rapidly", "gracefully", "profoundly", "fleetingly"]
    prepositions = ["under", "above", "through", "beyond", "within", "near", "across", "beneath", "among", "towards"]

    sentence_structures = [
        "{adj1} {noun1} {verb1} {adv1} {prep1} the {adj2} {noun2}.",
        "The {adj1} {noun1}, {adv1} {verb1}, {prep1} a {adj2} {noun2}.",
        "An {adj1} {noun1} {verb1} {adv1}, creating a {adj2} {noun2}.",
        "Amidst the {adj1} {noun1}, an {adj2} {noun2} {verb1} {adv1}.",
        "Where the {adj1} {noun1} {verb1}, a {adj2} {noun2} {adv1} {hides_or_appears}."
    ]

    hides_or_appears = random.choice(["hides", "appears"])

    # Pick random words for each category
    adj1 = random.choice(adjectives)
    adj2 = random.choice(adjectives)
    noun1 = random.choice(nouns)
    noun2 = random.choice(nouns)
    verb1 = random.choice(verbs)
    adv1 = random.choice(adverbs)
    prep1 = random.choice(prepositions)

    # Choose a random sentence structure and fill it
    sentence = random.choice(sentence_structures).format(
        adj1=adj1, noun1=noun1, verb1=verb1, adv1=adv1, prep1=prep1,
        adj2=adj2, noun2=noun2, hides_or_appears=hides_or_appears
    )

    return sentence.capitalize()

if __name__ == "__main__":
    print("Welcome to the Creative Text Generator!")
    print("Here are 5 unique sentences for you:\n")
    for _ in range(5):
        print(generate_creative_text())
