import java.nio.file.*;
import java.security.*;
import java.io.*;
public class SignContent {
    public static void main(String[] args)throws Exception{
        String password=System.getenv("QM_SIGNING_PASSWORD"),alias=System.getenv("QM_SIGNING_ALIAS");
        KeyStore ks=KeyStore.getInstance(new File(System.getenv("QM_SIGNING_FILE")),password.toCharArray());
        String kp=System.getenv("QM_SIGNING_KEY_PASSWORD");
        PrivateKey key=(PrivateKey)ks.getKey(alias,(kp==null?password:kp).toCharArray());
        Signature signer=Signature.getInstance(key.getAlgorithm().equals("EC")?"SHA256withECDSA":"SHA256withRSA");
        signer.initSign(key);signer.update(Files.readAllBytes(Path.of(args[0])));Files.write(Path.of(args[1]),signer.sign());
        Signature verifier=Signature.getInstance(signer.getAlgorithm());verifier.initVerify(ks.getCertificate(alias));verifier.update(Files.readAllBytes(Path.of(args[0])));
        if(!verifier.verify(Files.readAllBytes(Path.of(args[1]))))throw new SecurityException("Content signature self-check failed");
    }
}
