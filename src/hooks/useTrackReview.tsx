import { useState, useEffect, useCallback, useRef } from "react";
import { useAuthContext } from "../../Contexts/AuthContext";
import { getCurrentYear } from "../../utils";
import { useTrackContext } from "../../context/TrackContext";
import {
    fetchTracks,
    mutateUserProfile,
    resolvePreviewUrl,
    updateTrackReviewStep,
} from "@/bff/bff";
import { track as trackEvent } from "@amplitude/unified";
import { useLocalStorage } from "usehooks-ts";
import { toaster } from "@/components/toaster";
import { Track, YearRange } from "../../types";
import { User as UserProfile } from "@prisma/client";

export const useTrackReview = (reviewStep: number) => {
    const { reviewTracks, updateReviewTracks, changesMade, updateChangesMade } =
        useTrackContext();
    const [recentGenres, setRecentGenres] = useLocalStorage<string[]>(
        "recentGenres",
        []
    );
    const { user, userProfile, updateUserProfile, profileError } = useAuthContext();
    const [prevUserProfile, setPrevUserProfile] = useState<UserProfile | null>(
        userProfile
    );
    const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
    const [noTracks, setNoTracks] = useState<boolean>(false);
    const [showYearSelector, setShowYearSelector] = useState<boolean>(false);
    const [showGenreSelector, setShowGenreSelector] = useState<boolean>(false);
    const [listened, setListened] = useState<boolean>(false);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);
    const id = "review-toast";
    const [loading, setLoading] = useState<boolean>(true);
    const [loadMoreTracks, setLoadMoreTracks] = useState<boolean>(false);
    const [fetchAttempted, setFetchAttempted] = useState<boolean>(false);
    const [autoplayLoading, setAutoplayLoading] = useState<boolean>(false);
    const [indexOfTrack, setIndexOfTrack] = useState(0);
    const [resolvedPreviewUrl, setResolvedPreviewUrl] = useState<string>("");
    const [previewLoading, setPreviewLoading] = useState<boolean>(true);
    const previewCache = useRef<Map<string, string>>(new Map());
    const unplayableTracks = useRef<Set<string>>(new Set());
    const prefetchingTracks = useRef<Set<string>>(new Set());

    const comparisonUserProfile = (profile: UserProfile | null) => {
        if (profile === null) return;

        const { autoplay, curatedMode, lastActiveAt, swipeMode, ...rest } = profile;
        return JSON.stringify(rest);
    };

    const hasUserProfileChanged =
        comparisonUserProfile(prevUserProfile) !==
        comparisonUserProfile(userProfile);

    useEffect(() => {
        setPrevUserProfile(userProfile);
    }, [userProfile]);

    const fetchPreview = useCallback(async (trackId: string, signal?: AbortSignal): Promise<string | null> => {
        if (previewCache.current.has(trackId)) return previewCache.current.get(trackId)!;
        if (unplayableTracks.current.has(trackId)) return null;

        try {
            const proxyUrl = await resolvePreviewUrl(trackId);
            if (signal?.aborted) return null;
            if (!proxyUrl) {
                unplayableTracks.current.add(trackId);
                return null;
            }
            const res = await fetch(proxyUrl, { signal });
            if (!res.ok) {
                unplayableTracks.current.add(trackId);
                return null;
            }
            const blob = await res.blob();
            const objectUrl = URL.createObjectURL(blob);
            previewCache.current.set(trackId, objectUrl);
            return objectUrl;
        } catch (e) {
            if (e instanceof DOMException && e.name === "AbortError") return null;
            unplayableTracks.current.add(trackId);
            return null;
        }
    }, []);

    const prefetchUpcoming = useCallback((tracks: Track[], fromIndex: number) => {
        const PREFETCH_COUNT = 3;
        let queued = 0;
        for (let i = fromIndex + 1; i < tracks.length && queued < PREFETCH_COUNT; i++) {
            const track = tracks[i];
            if (
                unplayableTracks.current.has(track.id) ||
                previewCache.current.has(track.id) ||
                prefetchingTracks.current.has(track.id)
            ) continue;
            prefetchingTracks.current.add(track.id);
            queued++;
            fetchPreview(track.id).finally(() => {
                prefetchingTracks.current.delete(track.id);
            });
        }
    }, [fetchPreview]);

    useEffect(() => {
        const abortController = new AbortController();

        if (!currentTrack) return;

        setListened(false);
        setIsPlaying(false);
        setResolvedPreviewUrl("");
        setPreviewLoading(true);

        const tracks = reviewTracks[reviewStep].tracks;
        const currentIndex = tracks.findIndex((t) => t.id === currentTrack.id);
        if (currentIndex === -1) {
            setPreviewLoading(false);
            setLoading(false);
            return;
        }

        const tryTrackAtIndex = async (idx: number) => {
            if (abortController.signal.aborted) return;
            if (idx >= tracks.length) {
                setPreviewLoading(false);
                setLoading(false);
                return;
            }

            const track = tracks[idx];

            if (idx !== currentIndex) {
                setCurrentTrack(track as Track);
                return;
            }

            const blobUrl = await fetchPreview(track.id, abortController.signal);
            if (abortController.signal.aborted) return;

            if (!blobUrl) {
                tryTrackAtIndex(idx + 1);
                return;
            }

            setResolvedPreviewUrl(blobUrl);
            setPreviewLoading(false);
            prefetchUpcoming(tracks, idx);
        };

        tryTrackAtIndex(currentIndex);

        return () => {
            abortController.abort();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentTrack]);

    const clearPreviewCache = useCallback(() => {
        previewCache.current.forEach((url) => URL.revokeObjectURL(url));
        previewCache.current.clear();
        unplayableTracks.current.clear();
        prefetchingTracks.current.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const getTracks = useCallback(async () => {
        setCurrentTrack(null);
        clearPreviewCache();
        if (userProfile?.genres && user?.uid) {
            setLoading(true);
            return await fetchTracks({
                genres:
                    userProfile?.genres && reviewStep === 1
                        ? userProfile?.genres
                        : ["all"],
                startYear: Number(userProfile?.yearFrom || 1960),
                endYear: Number(userProfile?.yearTo || getCurrentYear()),
                userId: user.uid,
                reviewStep,
                limit: reviewStep === 1 ? 100 : null,
            });
        }

        return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        userProfile?.genres,
        user?.uid,
        userProfile?.yearFrom,
        userProfile?.yearTo,
        reviewStep,
    ]);

    useEffect(() => {
        setCurrentTrack(null);
        setLoading(true);
        setNoTracks(false);
    }, [reviewStep]);

    const onGetTracks = useCallback(
        async (forceFetch: boolean = false) => {
            if (forceFetch) {
                const tracks = await getTracks();
                setFetchAttempted(true);
                if (tracks && tracks.length > 0) {
                    updateReviewTracks(reviewStep, tracks, 0);
                    setLoading(false);
                    setNoTracks(false);
                    setLoadMoreTracks(false);
                } else {
                    setCurrentTrack(null);
                    setNoTracks(true);
                    setLoading(false);
                }
                updateChangesMade(reviewStep, false);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [getTracks]
    );

    useEffect(() => {
        if (reviewTracks[reviewStep].tracks.length > 0) {
            setLoading(false);
            setCurrentTrack(
                reviewTracks[reviewStep].tracks[
                    reviewTracks[reviewStep].currentTrack
                ] as Track
            );
        } else {
            setCurrentTrack(null);
            setLoading(false);

            if (reviewStep === 1) {
                setLoadMoreTracks(true);
            } else {
                setNoTracks(true);
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reviewTracks[reviewStep].tracks]);

    useEffect(() => {
        if (
            user?.uid &&
            userProfile?.genres &&
            userProfile?.yearFrom &&
            userProfile?.yearTo
        ) {
            onGetTracks(
                reviewStep === 1
                    ? changesMade[reviewStep as keyof typeof changesMade] ||
                          reviewTracks[reviewStep].tracks.length === 0
                    : changesMade[reviewStep as keyof typeof changesMade]
            );
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reviewStep, user?.uid]);

    useEffect(() => {
        if (hasUserProfileChanged) {
            onGetTracks(true);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasUserProfileChanged]);

    const showToast = useCallback(
        ({ type, title, description }: { type?: string; title?: string; description?: string }) => {
            toaster.create({
                id,
                title: title || "An error has occured.",
                description: description || "Please try again later.",
                type: (type as "success" | "error" | "warning" | "info") || "error",
                duration: 5000,
            });
        },
        []
    );

    const likeOrDislike = async (like: boolean) => {
        try {
            if (currentTrack && user?.uid) {
                setIndexOfTrack(
                    reviewTracks[reviewStep].tracks.findIndex(
                        (t) => t.id === currentTrack.id
                    )
                );

                setLoading(true);
                setPreviewLoading(true);
                const track = { ...currentTrack };
                const cachedUrl = previewCache.current.get(track.id);
                if (cachedUrl) {
                    URL.revokeObjectURL(cachedUrl);
                    previewCache.current.delete(track.id);
                }

                if (reviewTracks[reviewStep].tracks.length > 0) {
                    if (reviewTracks[reviewStep].tracks.length === 1) {
                        onGetTracks(
                            changesMade[reviewStep as keyof typeof changesMade]
                        );
                        await updateTrackReviewStep({
                            trackId: track.id,
                            reviewStep,
                            like,
                            userId: user.uid,
                            curatedMode: userProfile?.curatedMode ?? false,
                        });
                    } else {
                        updateTrackReviewStep({
                            trackId: track.id,
                            reviewStep,
                            like,
                            userId: user.uid,
                            curatedMode: userProfile?.curatedMode ?? false,
                        });
                    }

                    const currentIndex = reviewTracks[reviewStep].tracks.findIndex(
                        (t) => t.id === track.id
                    );
                    const remaining = reviewTracks[reviewStep].tracks.filter(
                        (t) => t.id !== track.id
                    );
                    const nextIndex = Math.min(currentIndex, remaining.length - 1);
                    updateReviewTracks(
                        reviewStep,
                        remaining,
                        Math.max(nextIndex, 0)
                    );
                }
                const nextStep = (!userProfile?.curatedMode && reviewStep === 1) ? 4 : reviewStep + 1;
                updateChangesMade(nextStep, true);
                trackEvent(like ? "Track Liked" : "Track Disliked", {
                    trackId: currentTrack.id,
                    artist: currentTrack.artist,
                    title: currentTrack.title,
                    genre: currentTrack.genre,
                    releaseYear: currentTrack.releaseYear,
                    reviewStep,
                    listened,
                });
            }
        } catch (error) {
            showToast({
                type: "error",
                title: "Error saving track",
            });
        }
    };

    const onGenreApply = async (selectedGenres: string[]) => {
        if (user?.uid) {
            const sorted = [...selectedGenres].sort();
            const prevSorted = [...(userProfile?.genres || ["all"])].sort();
            const changed = JSON.stringify(sorted) !== JSON.stringify(prevSorted);

            if (changed) {
                const newProfile = await mutateUserProfile({
                    userId: user.uid,
                    genres: selectedGenres,
                });
                trackEvent("Filter Applied", {
                    filterType: "genre",
                    genres: selectedGenres,
                    genreCount: selectedGenres.filter((g) => g !== "all").length,
                });
                setRecentGenres((prev) =>
                    Array.from(new Set([...prev, ...selectedGenres.filter((g) => g !== "all")]))
                );
                updateUserProfile(newProfile);
                setCurrentTrack(null);
                setListened(false);
                setIsPlaying(false);
            }
        }
        setShowGenreSelector(false);
    };

    const onYearConfirm = async (val: YearRange) => {
        const newProfile = await mutateUserProfile({
            userId: user?.uid || "",
            yearFrom: Number(val.from),
            yearTo: Number(val.to),
        });
        trackEvent("Filter Applied", {
            filterType: "year",
            yearFrom: Number(val.from),
            yearTo: Number(val.to),
        });
        updateUserProfile(newProfile);
        setCurrentTrack(null);
        setListened(false);
        setIsPlaying(false);
        setShowYearSelector(false);
    };

    return {
        onYearConfirm,
        onGenreApply,
        onGetTracks,
        likeOrDislike,
        recentGenres,
        setRecentGenres,
        user,
        userProfile,
        updateUserProfile,
        prevUserProfile,
        setPrevUserProfile,
        hasUserProfileChanged,
        currentTrack,
        setCurrentTrack,
        noTracks,
        setNoTracks,
        showYearSelector,
        setShowYearSelector,
        showGenreSelector,
        setShowGenreSelector,
        listened,
        setListened,
        isPlaying,
        setIsPlaying,
        id,
        loading,
        setLoading,
        loadMoreTracks,
        setLoadMoreTracks,
        fetchAttempted,
        setFetchAttempted,
        autoplayLoading,
        setAutoplayLoading,
        reviewTracks,
        updateReviewTracks,
        resolvedPreviewUrl,
        previewLoading,
        profileError,
    };
};
