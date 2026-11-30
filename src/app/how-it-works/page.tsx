import { Box, Flex, Text } from "@chakra-ui/react";
import BackHeader from "@/components/BackHeader";
import { MdLooksOne, MdLooksTwo, MdLooks3, MdLibraryMusic, MdTune, MdQueueMusic } from "react-icons/md";

const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
        {
            "@type": "Question",
            name: "How does Phoniquest work?",
            acceptedAnswer: {
                "@type": "Answer",
                text: "Phoniquest picks tracks completely at random from 89 genres. You listen to previews, like the ones you enjoy, and skip the rest. Liked tracks go to your personal library where you can re-listen and find purchase links.",
            },
        },
        {
            "@type": "Question",
            name: "What is Curated mode?",
            acceptedAnswer: {
                "@type": "Answer",
                text: "Curated mode adds two extra review steps before a track reaches your library. It helps you filter out impulse likes so only your genuine favourites make it through. It's off by default and can be toggled in the menu.",
            },
        },
        {
            "@type": "Question",
            name: "How do new track alerts work?",
            acceptedAnswer: {
                "@type": "Answer",
                text: "Follow genres you love in settings to see recently released tracks on the new tracks page. You can also enable email alerts to get notified when new releases drop in your favourite genres.",
            },
        },
    ],
};

const steps = [
    {
        icon: <MdLooksOne size={24} />,
        title: "Discover",
        description:
            "Browse random tracks matched to your genre and year preferences. Like the ones you enjoy, skip the rest.",
    },
    {
        icon: <MdLooksTwo size={24} />,
        title: "Review",
        description:
            "Liked tracks land here for a second listen. This helps you filter out impulse likes.",
        curatedOnly: true,
    },
    {
        icon: <MdLooks3 size={24} />,
        title: "Final check",
        description:
            "One last listen before a track earns a spot in your library. Only your favourites make it through.",
        curatedOnly: true,
    },
    {
        icon: <MdLibraryMusic size={24} />,
        title: "Library",
        description:
            "Your personal collection of tracks that made the cut. Browse, re-listen, and find purchase links.",
    },
];

const HowItWorks = () => {
    return (
        <Flex direction="column" minH="100dvh" bg="brand.bg">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
            <BackHeader title="How it works" />

                <Flex
                    flex={1}
                    direction="column"
                    alignItems="center"
                    px={[4, 6]}
                    py={[6, 8]}
                >
                    <Box w="full" maxW="520px">
                        <Flex direction="column" gap={4}>
                            {steps.map((step) => (
                                <Flex
                                    key={step.title}
                                    gap={4}
                                    p={4}
                                    rounded="lg"
                                    bg="brand.cardBg"
                                    border="1px solid"
                                    borderColor="brand.border"
                                    alignItems="flex-start"
                                >
                                    <Flex
                                        color="brand.primary"
                                        mt="2px"
                                        flexShrink={0}
                                    >
                                        {step.icon}
                                    </Flex>
                                    <Flex direction="column" gap={1}>
                                        <Flex alignItems="center" gap={2}>
                                            <Text
                                                fontSize="md"
                                                fontWeight="semibold"
                                                color="brand.textPrimary"
                                            >
                                                {step.title}
                                            </Text>
                                            {step.curatedOnly && (
                                                <Text
                                                    fontSize="xs"
                                                    color="brand.textMuted"
                                                    bg="brand.surfaceHover"
                                                    px={2}
                                                    py={0.5}
                                                    rounded="full"
                                                >
                                                    Curated mode
                                                </Text>
                                            )}
                                        </Flex>
                                        <Text
                                            fontSize="sm"
                                            color="brand.textSecondary"
                                        >
                                            {step.description}
                                        </Text>
                                    </Flex>
                                </Flex>
                            ))}
                        </Flex>

                        <Flex
                            mt={6}
                            gap={4}
                            p={4}
                            rounded="lg"
                            bg="brand.cardBg"
                            border="1px solid"
                            borderColor="brand.border"
                            alignItems="flex-start"
                        >
                            <Flex
                                color="brand.primary"
                                mt="2px"
                                flexShrink={0}
                            >
                                <MdTune size={24} />
                            </Flex>
                            <Flex direction="column" gap={1}>
                                <Text
                                    fontSize="md"
                                    fontWeight="semibold"
                                    color="brand.textPrimary"
                                >
                                    Curated mode
                                </Text>
                                <Text
                                    fontSize="sm"
                                    color="brand.textSecondary"
                                >
                                    Off by default. When enabled, liked tracks go through two extra review steps before reaching your library. Toggle it in the menu. Turning it off moves any in-progress tracks straight to your library.
                                </Text>
                            </Flex>
                        </Flex>

                        <Flex
                            mt={6}
                            gap={4}
                            p={4}
                            rounded="lg"
                            bg="brand.cardBg"
                            border="1px solid"
                            borderColor="brand.border"
                            alignItems="flex-start"
                        >
                            <Flex
                                color="brand.primary"
                                mt="2px"
                                flexShrink={0}
                            >
                                <MdQueueMusic size={24} />
                            </Flex>
                            <Flex direction="column" gap={1}>
                                <Text
                                    fontSize="md"
                                    fontWeight="semibold"
                                    color="brand.textPrimary"
                                >
                                    New tracks
                                </Text>
                                <Text
                                    fontSize="sm"
                                    color="brand.textSecondary"
                                >
                                    Follow genres you love in settings to see recently released tracks on the new tracks page. You can also enable email alerts to get notified when new releases drop.
                                </Text>
                            </Flex>
                        </Flex>
                    </Box>
                </Flex>
            </Flex>
    );
};

export default HowItWorks;
