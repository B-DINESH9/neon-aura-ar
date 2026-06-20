/**
 * NEON AURA AR - GESTURE RECOGNIZER
 * Classifies 3D hand landmarks into standard interactive gestures.
 */

function getDistance(p1, p2) {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y, p1.z - p2.z);
}

/**
 * Classify a hand's landmarks
 * @param {Array} landmarks - 21 MediaPipe hand landmark coordinates
 * @returns {Object} { gestureName, spreadPct, isPinching }
 */
export function analyzeHand(landmarks) {
    if (!landmarks || landmarks.length < 21) {
        return { gesture: 'None', spread: 0, isPinching: false };
    }

    const wrist = landmarks[0];
    
    // Finger tips & pip joints
    const fingers = {
        index:  { tip: landmarks[8],  pip: landmarks[6] },
        middle: { tip: landmarks[12], pip: landmarks[10] },
        ring:   { tip: landmarks[16], pip: landmarks[14] },
        pinky:  { tip: landmarks[20], pip: landmarks[18] }
    };

    // Calculate extension states using distance to wrist
    const indexExt  = getDistance(fingers.index.tip, wrist) > getDistance(fingers.index.pip, wrist);
    const middleExt = getDistance(fingers.middle.tip, wrist) > getDistance(fingers.middle.pip, wrist);
    const ringExt   = getDistance(fingers.ring.tip, wrist) > getDistance(fingers.ring.pip, wrist);
    const pinkyExt  = getDistance(fingers.pinky.tip, wrist) > getDistance(fingers.pinky.pip, wrist);

    // Thumb extension relative to middle knuckle (9)
    const thumbTip = landmarks[4];
    const indexKnuckle = landmarks[5];
    const thumbExt = getDistance(thumbTip, indexKnuckle) > 0.08;

    // Pinch: Thumb Tip (4) and Index Tip (8) proximity
    const pinchDist = getDistance(thumbTip, fingers.index.tip);
    const isPinching = pinchDist < 0.035; // 3.5% of screen coordinate scale

    // Hand Spread: Distance between index tip (8) and pinky tip (20)
    // Normalized roughly to a percentage
    const currentSpread = getDistance(fingers.index.tip, fingers.pinky.tip);
    // Typical palm spread ranges from 0.04 (closed) to 0.28 (fully open)
    let spreadPct = Math.round((currentSpread - 0.04) / 0.24 * 100);
    spreadPct = Math.max(0, Math.min(100, spreadPct));

    // Determine Gesture Name
    let gesture = 'None';
    
    if (isPinching) {
        gesture = 'Pinch';
    } else if (indexExt && middleExt && ringExt && pinkyExt) {
        gesture = 'Open Hand';
    } else if (!indexExt && !middleExt && !ringExt && !pinkyExt) {
        gesture = 'Fist';
    } else if (indexExt && middleExt && !ringExt && !pinkyExt) {
        gesture = 'Peace Sign';
    } else if (indexExt && pinkyExt && !middleExt && !ringExt) {
        // Spider-man or Rock horns: Index and Pinky extended, Middle and Ring folded
        gesture = 'Spider-man';
    } else if (indexExt && thumbExt && !middleExt && !ringExt && !pinkyExt) {
        gesture = 'L-Sign';
    }

    return {
        gesture,
        spread: spreadPct,
        isPinching
    };
}
